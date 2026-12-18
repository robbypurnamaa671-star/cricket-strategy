// End-to-end smoke test in a phone-sized Chrome window.
// Usage: npm run build && npx vite preview --port 4173 & node scripts/smoke-test.mjs [url] [screenshotDir]
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const URL = process.argv[2] ?? 'http://localhost:4173/'
const SHOTS = process.argv[3] ?? ''
const KEY = 'cricket-strategy:data'
const results = []
const errors = []

const ok = (name, cond, extra = '') => {
  results.push({ name, pass: !!cond })
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`)
}

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const ctx = await browser.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true, acceptDownloads: true })
const page = await ctx.newPage()
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(e.message))

const shot = async (name) => {
  if (!SHOTS) return
  fs.mkdirSync(SHOTS, { recursive: true })
  await page.waitForTimeout(250)
  await page.screenshot({ path: `${SHOTS}/${name}.png` })
}
// saves are debounced by 250 ms, so wait a moment before reading storage
const data = async () => {
  await page.waitForTimeout(350)
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY)
}
const go = async (hash) => {
  await page.goto(URL + '#' + hash)
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(150)
}
const tap = (sel) => page.locator(sel).first().click()
const byText = (t) => page.getByText(t, { exact: true }).first()

/** Real touch drag through CDP, the way a finger moves in the Android WebView. */
async function touchDrag(from, to, steps = 8) {
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y }] })
  for (let i = 1; i <= steps; i++) {
    const x = from.x + ((to.x - from.x) * i) / steps
    const y = from.y + ((to.y - from.y) * i) / steps
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await cdp.detach()
}

// ---------- first run ----------
await go('/')
await page.evaluate(() => localStorage.clear())
await page.reload()
await page.waitForLoadState('networkidle')
ok('home renders', await byText('Recent match plans').isVisible())
ok('example data saved on first run', (await data())?.formations?.length >= 9)
await shot('01-home-dark')

for (const [hash, text] of [['/board', 'Tactics Board'], ['/teams', 'Teams'], ['/plans/matches', 'Match plans'], ['/plans/batting', 'Batting plans'], ['/plans/bowling', 'Bowling plans'], ['/plans/scenarios', 'Match scenarios'], ['/library', 'Strategy Library'], ['/settings', 'Settings']]) {
  await go(hash)
  const h = page.locator('h1', { hasText: text }).first()
  ok(`route ${hash}`, await h.waitFor({ timeout: 5000 }).then(() => true, () => false))
}
await go('/')
await page.locator('nav a', { hasText: 'Board' }).click()
ok('bottom nav navigates', page.url().endsWith('#/board'))
await shot('02-board-list')

// ---------- tactics board ----------
await go('/board/ex-f-t20-pp')
await shot('03-board-powerplay')
const marker = page.locator('[data-fielder="ex-f-t20-pp-4"]') // cover
const box = await marker.boundingBox()
const before = (await data()).formations.find((f) => f.id === 'ex-f-t20-pp').fielders.find((f) => f.id === 'ex-f-t20-pp-4')
await touchDrag({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, { x: box.x + box.width / 2 - 40, y: box.y + box.height / 2 + 110 })
await page.waitForTimeout(400)
const after = (await data()).formations.find((f) => f.id === 'ex-f-t20-pp').fielders.find((f) => f.id === 'ex-f-t20-pp-4')
ok('touch drag moves a fielder and saves normalised coords', after.y > before.y + 0.05 && after.x < 1 && after.y < 1, `${before.x},${before.y} -> ${after.x},${after.y}`)
ok('dragged fielder is relabelled from its new spot', after.label !== before.label, `${before.label} -> ${after.label}`)
ok('selected panel opens', await page.getByText('Move to a named position').isVisible())
await shot('04-board-selected')

// mouse drag too (desktop / emulator)
const mk2 = page.locator('[data-fielder="ex-f-t20-pp-9"]') // third man
const b2 = await mk2.boundingBox()
await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2)
await page.mouse.down()
await page.mouse.move(b2.x + 150, b2.y + 300, { steps: 6 })
await page.mouse.up()
await page.waitForTimeout(400)
const tm = (await data()).formations.find((f) => f.id === 'ex-f-t20-pp').fielders.find((f) => f.id === 'ex-f-t20-pp-9')
ok('mouse drag moves a fielder', tm.y > 0.3, `${tm.label} ${tm.x},${tm.y}`)

// drag far outside: stays inside rope
const mk3 = page.locator('[data-fielder="ex-f-t20-pp-6"]')
const b3 = await mk3.boundingBox()
await touchDrag({ x: b3.x + b3.width / 2, y: b3.y + b3.height / 2 }, { x: 390, y: b3.y + 5 })
await page.waitForTimeout(300)
const edge = (await data()).formations.find((f) => f.id === 'ex-f-t20-pp').fielders.find((f) => f.id === 'ex-f-t20-pp-6')
ok('fielder cannot leave the field', Math.hypot(edge.x - 0.5, edge.y - 0.5) <= 0.4525, `${edge.x},${edge.y}`)

// undo twice restores third man then reverts the edge drag
await page.getByRole('button', { name: 'Undo' }).click()
await page.waitForTimeout(200)
const undone = (await data()).formations.find((f) => f.id === 'ex-f-t20-pp').fielders.find((f) => f.id === 'ex-f-t20-pp-6')
ok('undo reverts the last move', Math.abs(undone.x - edge.x) > 0.01)
await page.getByRole('button', { name: 'Redo' }).click()
await page.waitForTimeout(200)
const redone = (await data()).formations.find((f) => f.id === 'ex-f-t20-pp').fielders.find((f) => f.id === 'ex-f-t20-pp-6')
ok('redo re-applies it', Math.abs(redone.x - edge.x) < 1e-6)

// restriction warning: >2 out in powerplay
const outside = await page.locator('text=/fielders outside the inner circle/').count()
ok('powerplay restriction warning shown when too many are out', outside > 0)
await shot('05-board-warning')

// reload keeps coordinates
await page.reload()
await page.waitForLoadState('networkidle')
const persisted = (await data()).formations.find((f) => f.id === 'ex-f-t20-pp').fielders.find((f) => f.id === 'ex-f-t20-pp-4')
ok('coordinates persist after restart', persisted.x === after.x && persisted.y === after.y)

// mirror for LHB
await page.getByRole('button', { name: 'RHB' }).click()
await page.waitForTimeout(200)
const mir = (await data()).formations.find((f) => f.id === 'ex-f-t20-pp')
ok('mirror flips to left-handed batter', mir.hand === 'L' && Math.abs(mir.fielders.find((f) => f.id === 'ex-f-t20-pp-4').x - (1 - after.x)) < 1e-3)
await page.getByRole('button', { name: 'LHB' }).click()

// zoom view
await page.getByRole('button', { name: 'Close-in' }).click()
ok('close-in zoom toggles', await page.getByRole('button', { name: 'Full field' }).isVisible())
await shot('06-board-closein')
await page.getByRole('button', { name: 'Full field' }).click()

// snap to named position
await page.locator('[data-fielder="ex-f-t20-pp-4"]').click()
await page.locator('select').filter({ hasText: 'Choose a position' }).selectOption('gully')
await page.waitForTimeout(200)
const snapped = (await data()).formations.find((f) => f.id === 'ex-f-t20-pp').fielders.find((f) => f.id === 'ex-f-t20-pp-4')
ok('snap to named position', snapped.label === 'Gully', snapped.label)

// reset
await page.getByRole('button', { name: 'Reset' }).click()
await page.getByRole('alertdialog').getByRole('button', { name: 'Reset' }).click()
await page.waitForTimeout(200)
const reset = (await data()).formations.find((f) => f.id === 'ex-f-t20-pp')
ok('reset to default field', reset.fielders.map((f) => f.label).includes('Third Man') && reset.fielders.length === 11)

// new formation via sheet
await go('/board')
await page.getByRole('button', { name: 'New', exact: true }).click()
await page.getByPlaceholder('e.g. Powerplay vs left-hander').fill('Test death field')
await page.getByRole('button', { name: 'Create and open board' }).click()
await page.waitForTimeout(300)
ok('new formation created and opened', (await page.locator('h1').first().textContent()).includes('Test death field'))
await page.getByRole('button', { name: 'More' }).click()
await page.getByRole('button', { name: 'Save a copy' }).click()
await page.waitForTimeout(300)
ok('duplicate formation', (await data()).formations.some((f) => f.name === 'Test death field (copy)'))

// ---------- teams ----------
await go('/teams')
await page.getByRole('button', { name: 'New', exact: true }).click()
await page.getByPlaceholder('e.g. Riverside CC 2nd XI').fill('Smoke XI')
await page.getByRole('button', { name: 'Create team' }).click()
await page.waitForTimeout(200)
for (const [n, j] of [['Alpha One', '1'], ['Bravo Two', '2'], ['Charlie Three', '3']]) {
  await page.getByRole('button', { name: 'Player', exact: true }).click()
  await page.getByPlaceholder('Player name').fill(n)
  await page.getByPlaceholder('#').fill(j)
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await page.waitForTimeout(150)
}
let team = (await data()).teams.find((t) => t.name === 'Smoke XI')
ok('team created with 3 players', team?.players.length === 3)
await byText('Alpha One').click()
await page.getByRole('switch', { name: 'Captain' }).click()
await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
team = (await data()).teams.find((t) => t.name === 'Smoke XI')
ok('captain set', team.captainId === team.players[0].id)
await page.getByRole('tab', { name: 'Playing XI' }).click()
for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'XI', exact: true }).first().click()
team = (await data()).teams.find((t) => t.name === 'Smoke XI')
ok('players added to XI', team.lineups[0].xi.length === 3)
await page.getByRole('button', { name: 'Move Alpha One down' }).click()
team = (await data()).teams.find((t) => t.name === 'Smoke XI')
ok('batting order rearranged', team.lineups[0].xi[1] === team.players[0].id)
await go('/teams/ex-team?tab=xi')
await shot('07-team-xi')
await go('/teams/ex-team')
await shot('08-team-squad')

// ---------- batting ----------
await go('/plans/batting')
await page.getByRole('button', { name: 'New', exact: true }).click()
await page.waitForTimeout(200)
await page.getByPlaceholder('e.g. Opener vs swing bowling').fill('Smoke batting plan')
await page.getByRole('checkbox', { name: 'Cover' }).click()
await page.getByPlaceholder('How to play the new ball and the fielding restrictions').fill('See off the new ball')
await page.waitForTimeout(400)
const bp = (await data()).battingPlans.find((b) => b.title === 'Smoke batting plan')
ok('batting plan saved with scoring zone and phase note', bp?.zones.includes('cover') && bp.powerplay === 'See off the new ball')
await go('/batting/ex-bp1')
await shot('09-batting-plan')

// ---------- bowling ----------
await go('/plans/bowling')
await page.getByRole('button', { name: 'New', exact: true }).click()
await page.waitForTimeout(200)
await page.getByRole('gridcell', { name: 'Wide outside off, Yorker' }).click()
await page.getByRole('button', { name: 'Slower ball', exact: true }).click()
await page.waitForTimeout(400)
const bw = (await data()).bowlingProfiles[0]
ok('bowling profile: pitch map sets line/length and variations', bw.line === 'wide-outside-off' && bw.length === 'yorker' && bw.variations.includes('Slower ball'))
await go('/bowling/ex-bw1')
await shot('10-bowling-profile')
await go('/overs/ex-op1')
ok('over plan shows workload OK', await page.getByText('Workload is within the usual limits.').waitFor({ timeout: 5000 }).then(() => true, () => false))
await shot('11-over-plan')

// ---------- scenarios ----------
await go('/plans/scenarios')
await shot('12-scenarios')
await page.getByRole('button', { name: 'New', exact: true }).click()
await page.getByRole('dialog').getByText('Chasing a high target', { exact: true }).click()
await page.waitForTimeout(200)
await page.getByPlaceholder('e.g. 185').fill('201')
await page.waitForTimeout(400)
ok('scenario created and edited', (await data()).scenarios.some((s) => s.type === 'chase-high' && s.target === '201'))

// ---------- match plan ----------
await go('/')
await page.getByRole('button', { name: /New match plan/ }).click()
await page.waitForTimeout(200)
await page.getByPlaceholder('Opposition team').fill('Smoke Opponents')
await page.getByRole('button', { name: 'Add', exact: true }).first().click()
await page.getByRole('dialog').locator('button[aria-pressed]').first().click()
await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click()
await page.waitForTimeout(400)
const mp = (await data()).matchPlans.find((m) => m.opponent === 'Smoke Opponents')
ok('match plan created with a field and a batting order', mp && mp.formationIds.length === 1 && mp.battingOrder.length === 11)
await page.getByRole('button', { name: 'Move Arjun Mehta down' }).click()
await page.waitForTimeout(300)
ok('match batting order adjustable', (await data()).matchPlans.find((m) => m.opponent === 'Smoke Opponents').battingOrder[1] === 'ex-p1')
await go('/match/ex-m1')
await shot('13-match-plan')
await go('/plans/matches')
await page.getByRole('button', { name: /Actions for League match/ }).click()
await page.getByRole('button', { name: 'Archive' }).click()
ok('archive match plan', (await data()).matchPlans.find((m) => m.id === 'ex-m1').archived === true)

// ---------- library ----------
await go('/library')
await shot('14-library')
await page.getByPlaceholder('Search tactics, positions, rules…').fill('yorker')
ok('library search', (await page.locator('main button').count()) > 0)
await go('/library/positions-guide')
await page.getByRole('button', { name: 'Deep Mid-Wicket' }).click()
await shot('15-positions')
await go('/library/rules-fielding-restrictions')
ok('rules page explains regulation vs tactic', await page.getByText('Regulation, not tactic.').isVisible())
await go('/library/death-bowling')
await page.getByRole('button', { name: 'Bookmark' }).click()
ok('bookmark a topic', (await data()).prefs.bookmarks.includes('death-bowling'))
await shot('16-topic')

// ---------- export / import ----------
await go('/settings')
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export backup (JSON)' }).click()])
const exported = fs.readFileSync(await dl.path(), 'utf8')
ok('JSON export downloads', JSON.parse(exported).app === 'cricket-strategy')
await page.getByRole('button', { name: 'Delete all local data' }).click()
await page.getByRole('alertdialog').getByRole('button', { name: 'Delete everything' }).click()
await page.waitForTimeout(300)
ok('delete all data', (await data()).teams.length === 0)
fs.writeFileSync('/tmp/cs-backup.json', exported)
await page.locator('input[type=file]').setInputFiles('/tmp/cs-backup.json')
await page.getByRole('alertdialog').getByRole('button', { name: 'Restore' }).click()
await page.waitForTimeout(300)
const restored = await data()
ok('JSON import restores everything', restored.teams.length === 2 && restored.formations.some((f) => f.name === 'Test death field (copy)'))

// corrupted storage recovers
await page.evaluate((k) => localStorage.setItem(k, '{broken'), KEY)
await page.reload()
await page.waitForLoadState('networkidle')
ok('corrupted data recovers from backup copy', (await data())?.teams?.length >= 1)

// ---------- light theme ----------
await go('/settings')
await page.getByRole('tab', { name: 'Light' }).click()
ok('light theme applies', !(await page.evaluate(() => document.documentElement.classList.contains('dark'))))
await shot('17-settings-light')
await go('/')
await shot('18-home-light')
await go('/board/ex-f-t20-death')
await shot('19-board-light')
await go('/board/ex-f-newball')
await page.locator('[data-fielder="ex-f-newball-3"]').click()
await shot('20-board-light-selected')

// ---------- small screen ----------
await page.setViewportSize({ width: 320, height: 640 })
await go('/board/ex-f-odi-middle')
const svgW = await page.locator('svg.field-svg').evaluate((e) => e.getBoundingClientRect().width)
ok('field fits a 320px screen', svgW <= 320 && svgW > 280, `${svgW}px`)
await page.setViewportSize({ width: 800, height: 1280 })
await go('/board/ex-f-odi-middle')
const svgT = await page.locator('svg.field-svg').evaluate((e) => e.getBoundingClientRect().width)
ok('field scales up on a tablet', svgT > 600, `${svgT}px`)

const filtered = errors.filter((e) => !/favicon/.test(e))
ok('no console errors', filtered.length === 0, filtered.join(' | '))

await browser.close()
const failed = results.filter((r) => !r.pass)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length ? 1 : 0)
