// Field geometry, named fielding positions and restriction checks.
//
// Coordinates are normalised to the square that bounds the ground: (0,0) top-left,
// (1,1) bottom-right. The striker's end is at the top and the bowler runs in from the
// bottom, like the TV view from behind the bowler. For a right-handed batter the off
// side is therefore on the LEFT of the screen. Left-handers mirror x.

import type { Fielder, Format, Hand, RuleSet } from './types'
import { uid } from './util'

export const CENTER = 0.5
export const BOUNDARY_R = 0.47 // the rope
export const MAX_R = 0.452 // markers stay inside the rope
export const STRIKER_Y = 0.42
export const BOWLER_Y = 0.58
export const PITCH_HALF_W = 0.018
export const POPPING_Y = STRIKER_Y + 0.012
export const RING_R = 0.21 // the 30-yard (27.43 m) inner circle, drawn as two arcs joined by straight lines
export const MIN_GAP = 0.044 // minimum spacing between markers

export interface NamedPosition {
  key: string
  name: string
  short: string
  x: number // right-handed batter
  y: number
  depth: 'close' | 'ring' | 'deep'
  about: string
}

export const POSITIONS: NamedPosition[] = [
  { key: 'wk', name: 'Wicketkeeper', short: 'WK', x: 0.5, y: 0.345, depth: 'close', about: 'Stands behind the stumps; up to the stumps for spin, back for pace.' },
  { key: 'bowler', name: 'Bowler', short: 'BWL', x: 0.5, y: 0.63, depth: 'close', about: 'Follows through towards the striker after delivery.' },
  { key: 'slip1', name: '1st Slip', short: '1S', x: 0.452, y: 0.336, depth: 'close', about: 'Next to the keeper on the off side, waiting for the outside edge.' },
  { key: 'slip2', name: '2nd Slip', short: '2S', x: 0.406, y: 0.347, depth: 'close', about: 'Wider in the cordon for thicker edges, often against pace.' },
  { key: 'slip3', name: '3rd Slip', short: '3S', x: 0.362, y: 0.364, depth: 'close', about: 'An extra catcher when the ball is swinging or bouncing.' },
  { key: 'gully', name: 'Gully', short: 'GUL', x: 0.315, y: 0.394, depth: 'close', about: 'Square of the slips for slashed edges and cut shots in the air.' },
  { key: 'legslip', name: 'Leg Slip', short: 'LS', x: 0.552, y: 0.336, depth: 'close', about: 'Behind the keeper on the leg side for glances and strangles.' },
  { key: 'leggully', name: 'Leg Gully', short: 'LG', x: 0.62, y: 0.37, depth: 'close', about: 'Close on the leg side behind square for the fended short ball.' },
  { key: 'sillypoint', name: 'Silly Point', short: 'SP', x: 0.438, y: 0.448, depth: 'close', about: 'Very close on the off side for bat-pad catches off spin.' },
  { key: 'shortleg', name: 'Short Leg', short: 'SL', x: 0.565, y: 0.446, depth: 'close', about: 'Very close on the leg side for bat-pad catches.' },
  { key: 'point', name: 'Point', short: 'PT', x: 0.315, y: 0.44, depth: 'ring', about: 'Square on the off side; stops cuts and quick singles.' },
  { key: 'backpoint', name: 'Backward Point', short: 'BP', x: 0.33, y: 0.405, depth: 'ring', about: 'Slightly behind square for the cut and late cut.' },
  { key: 'cover', name: 'Cover', short: 'CV', x: 0.34, y: 0.525, depth: 'ring', about: 'Between point and mid-off; the main off-side ring fielder.' },
  { key: 'extracover', name: 'Extra Cover', short: 'XC', x: 0.385, y: 0.585, depth: 'ring', about: 'Straighter than cover for the cover drive.' },
  { key: 'midoff', name: 'Mid-Off', short: 'MO', x: 0.44, y: 0.665, depth: 'ring', about: 'Straight on the off side near the bowler.' },
  { key: 'midon', name: 'Mid-On', short: 'MN', x: 0.56, y: 0.665, depth: 'ring', about: 'Straight on the leg side near the bowler.' },
  { key: 'midwicket', name: 'Mid-Wicket', short: 'MW', x: 0.665, y: 0.545, depth: 'ring', about: 'Leg side between mid-on and square leg; stops the flick and the pull along the ground.' },
  { key: 'squareleg', name: 'Square Leg', short: 'SQ', x: 0.69, y: 0.45, depth: 'ring', about: 'Square on the leg side; also the square-leg umpire\u2019s area.' },
  { key: 'shortfine', name: 'Short Fine Leg', short: 'SFL', x: 0.62, y: 0.32, depth: 'ring', about: 'Inside the circle behind square on the leg side; saves the single off glances.' },
  { key: 'thirdman', name: 'Third Man', short: '3M', x: 0.213, y: 0.169, depth: 'deep', about: 'Deep behind square on the off side for edges and late cuts.' },
  { key: 'fineleg', name: 'Fine Leg', short: 'FL', x: 0.718, y: 0.12, depth: 'deep', about: 'Deep and fine on the leg side for glances and top-edged hooks.' },
  { key: 'longleg', name: 'Long Leg', short: 'LL', x: 0.835, y: 0.218, depth: 'deep', about: 'Deep backward square on the leg side for the hook shot.' },
  { key: 'deepbackpoint', name: 'Deep Backward Point', short: 'DBP', x: 0.114, y: 0.293, depth: 'deep', about: 'Boundary rider for the upper cut and slashed drives.' },
  { key: 'deeppoint', name: 'Deep Point', short: 'DP', x: 0.066, y: 0.441, depth: 'deep', about: 'Square on the off-side boundary for the cut.' },
  { key: 'deepcover', name: 'Deep Cover', short: 'DC', x: 0.115, y: 0.665, depth: 'deep', about: 'Off-side boundary rider for drives through cover ("the sweeper").' },
  { key: 'deepextracover', name: 'Deep Extra Cover', short: 'DXC', x: 0.215, y: 0.79, depth: 'deep', about: 'Off-side boundary between deep cover and long-off for the lofted drive.' },
  { key: 'longoff', name: 'Long-Off', short: 'LO', x: 0.349, y: 0.911, depth: 'deep', about: 'Straight on the off-side boundary.' },
  { key: 'longon', name: 'Long-On', short: 'LN', x: 0.651, y: 0.911, depth: 'deep', about: 'Straight on the leg-side boundary.' },
  { key: 'cowcorner', name: 'Cow Corner', short: 'CC', x: 0.82, y: 0.8, depth: 'deep', about: 'Leg-side boundary between long-on and deep mid-wicket for the slog.' },
  { key: 'deepmidwicket', name: 'Deep Mid-Wicket', short: 'DMW', x: 0.89, y: 0.64, depth: 'deep', about: 'Leg-side boundary for the pull and slog sweep.' },
  { key: 'deepsquareleg', name: 'Deep Square Leg', short: 'DSL', x: 0.935, y: 0.451, depth: 'deep', about: 'Square on the leg-side boundary for the pull and sweep.' },
]

export const positionByKey = (key: string) => POSITIONS.find((p) => p.key === key)

const mirror = (x: number) => 1 - x

/** Positions as they appear for the given batter. */
export function positionXY(p: NamedPosition, hand: Hand) {
  return { x: hand === 'R' ? p.x : mirror(p.x), y: p.y }
}

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by)

/** Distance from a point to the pitch centre line segment (used for the stadium-shaped ring). */
function distToPitchLine(x: number, y: number) {
  const cy = Math.min(BOWLER_Y, Math.max(STRIKER_Y, y))
  return dist(x, y, CENTER, cy)
}

export const isOutsideRing = (x: number, y: number) => distToPitchLine(x, y) > RING_R

export function isLegSide(x: number, hand: Hand) {
  return hand === 'R' ? x > CENTER : x < CENTER
}

/** Nearest named position for a point, or a descriptive fallback. */
export function describePoint(x: number, y: number, hand: Hand, exclude: string[] = []): { key?: string; name: string } {
  let best: NamedPosition | undefined
  let bestD = Infinity
  for (const p of POSITIONS) {
    if (p.key === 'wk' || p.key === 'bowler' || exclude.includes(p.key)) continue
    const q = positionXY(p, hand)
    const d = dist(x, y, q.x, q.y)
    if (d < bestD) {
      bestD = d
      best = p
    }
  }
  const threshold = best && best.depth === 'deep' ? 0.12 : best?.depth === 'close' ? 0.035 : 0.065
  if (best && bestD <= threshold) return { key: best.key, name: best.name }
  const side = Math.abs(x - CENTER) < 0.03 ? 'straight' : isLegSide(x, hand) ? 'leg side' : 'off side'
  const behind = y < POPPING_Y ? 'behind square, ' : ''
  const r = dist(x, y, CENTER, CENTER)
  const depth = isOutsideRing(x, y) ? 'Deep' : r < 0.12 ? 'Close' : 'Ring'
  return { name: `${depth} (${behind}${side})` }
}

/** Keep a marker on the field, off the pitch strip and away from other markers. */
export function constrain(x: number, y: number, others: { x: number; y: number }[], allowPitch = false) {
  // inside the rope
  let dx = x - CENTER
  let dy = y - CENTER
  const r = Math.hypot(dx, dy)
  if (r > MAX_R) {
    x = CENTER + (dx / r) * MAX_R
    y = CENTER + (dy / r) * MAX_R
  }
  // not standing on the pitch (fielders must keep off it)
  if (!allowPitch && Math.abs(x - CENTER) < PITCH_HALF_W + 0.012 && y > STRIKER_Y - 0.005 && y < BOWLER_Y + 0.005) {
    x = x < CENTER ? CENTER - PITCH_HALF_W - 0.012 : CENTER + PITCH_HALF_W + 0.012
  }
  // gentle separation from neighbours
  for (let pass = 0; pass < 3; pass++) {
    let moved = false
    for (const o of others) {
      dx = x - o.x
      dy = y - o.y
      const d = Math.hypot(dx, dy)
      if (d < MIN_GAP) {
        const push = MIN_GAP - d + 0.001
        const ux = d < 1e-6 ? 1 : dx / d
        const uy = d < 1e-6 ? 0 : dy / d
        x += ux * push
        y += uy * push
        moved = true
      }
    }
    if (!moved) break
  }
  dx = x - CENTER
  dy = y - CENTER
  const r2 = Math.hypot(dx, dy)
  if (r2 > MAX_R) {
    x = CENTER + (dx / r2) * MAX_R
    y = CENTER + (dy / r2) * MAX_R
  }
  return { x: round(x), y: round(y) }
}

const round = (n: number) => Math.round(n * 10000) / 10000

export function fielderFromKey(key: string, hand: Hand): Fielder {
  const p = positionByKey(key)!
  const { x, y } = positionXY(p, hand)
  const kind = key === 'wk' ? 'keeper' : key === 'bowler' ? 'bowler' : 'fielder'
  return { id: uid(), label: p.name, autoLabel: kind === 'fielder', x, y, kind }
}

export const DEFAULT_KEYS = ['wk', 'bowler', 'slip1', 'point', 'cover', 'midoff', 'midon', 'midwicket', 'squareleg', 'fineleg', 'thirdman']

export const defaultField = (hand: Hand = 'R') => DEFAULT_KEYS.map((k) => fielderFromKey(k, hand))

/** Flip every marker for the other-handed batter. */
export function mirrorFielders(fielders: Fielder[]): Fielder[] {
  return fielders.map((f) => ({ ...f, x: round(mirror(f.x)) }))
}

// ---------- restrictions ----------

export interface PhaseOption {
  id: string
  label: string
  maxOutside: number | null
}

export function phasesFor(format: Format | 'any', rules: RuleSet): PhaseOption[] {
  if (format === 'test' || format === 'any') return [{ id: 'none', label: 'No circle limit', maxOutside: null }]
  const list = rules[format]
  return list.map((p, i) => ({ id: String(i), label: `Overs ${p.from}\u2013${p.to}`, maxOutside: p.maxOutside }))
}

export interface FieldCheck {
  outside: number
  inside: number
  behindSquareLeg: number
  legSide: number
  offSide: number
  issues: string[]
}

export function checkField(fielders: Fielder[], hand: Hand, format: Format | 'any', maxOutside: number | null, rules: RuleSet): FieldCheck {
  const field = fielders.filter((f) => f.kind === 'fielder')
  const outside = field.filter((f) => isOutsideRing(f.x, f.y)).length
  const legSide = field.filter((f) => isLegSide(f.x, hand)).length
  const offSide = field.length - legSide
  const behindSquareLeg = fielders.filter((f) => f.kind !== 'keeper' && isLegSide(f.x, hand) && f.y < POPPING_Y).length
  const issues: string[] = []
  if (fielders.length !== 11) issues.push(`${fielders.length} players on the field. A full side is 11 (including bowler and keeper).`)
  if (maxOutside !== null && outside > maxOutside)
    issues.push(`${outside} fielders outside the inner circle; this phase allows ${maxOutside}.`)
  if (behindSquareLeg > rules.maxBehindSquareLeg)
    issues.push(`${behindSquareLeg} fielders behind square on the leg side; Law 28.4 allows ${rules.maxBehindSquareLeg} (keeper excluded).`)
  if ((format === 'odi' || format === 't20') && legSide > rules.maxLegSideLimitedOvers)
    issues.push(`${legSide} fielders on the leg side; ICC limited-overs playing conditions allow ${rules.maxLegSideLimitedOvers}.`)
  return { outside, inside: field.length - outside, behindSquareLeg, legSide, offSide, issues }
}

export const DEFAULT_RULES: RuleSet = {
  odi: [
    { from: 1, to: 10, maxOutside: 2 },
    { from: 11, to: 40, maxOutside: 4 },
    { from: 41, to: 50, maxOutside: 5 },
  ],
  t20: [
    { from: 1, to: 6, maxOutside: 2 },
    { from: 7, to: 20, maxOutside: 5 },
  ],
  local: [
    { from: 1, to: 6, maxOutside: 2 },
    { from: 7, to: 30, maxOutside: 5 },
  ],
  maxBehindSquareLeg: 2,
  maxLegSideLimitedOvers: 5,
}
