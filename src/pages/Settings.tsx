import { Download, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button, Card, Input, Label, Page, Section, Segmented, Select, Toggle, confirmDialog } from '../components/ui'
import { FORMATS } from '../lib/cricket'
import { DEFAULT_RULES } from '../lib/field'
import { exportFile, readFileText } from '../lib/share'
import { exportPayload, parseImport } from '../lib/storage'
import { deleteEverything, getData, replaceAll, resetToExamples, setData, setPrefs, useData } from '../lib/store'
import { toast } from '../lib/toast'
import type { Format, Prefs, RulePhase, RuleSet } from '../lib/types'

const APP_VERSION = '1.0.0'

export default function Settings() {
  const d = useData()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const size = new Blob([JSON.stringify(d)]).size

  const doExport = async () => {
    setBusy(true)
    try {
      const stamp = new Date().toISOString().slice(0, 10)
      const msg = await exportFile(`cricket-strategy-backup-${stamp}.json`, exportPayload(getData()))
      toast(msg)
    } catch (e) {
      toast(`Export failed: ${(e as Error).message}`, 'error')
    } finally {
      setBusy(false)
    }
  }

  const doImport = async (file?: File) => {
    if (!file) return
    try {
      const data = parseImport(await readFileText(file))
      const counts = `${data.teams.length} teams, ${data.formations.length} formations, ${data.matchPlans.length} match plans`
      if (await confirmDialog({ title: 'Restore this backup?', text: `It contains ${counts}. Everything currently on this device will be replaced.`, confirm: 'Restore', danger: true })) {
        replaceAll({ ...data, prefs: { ...data.prefs, onboarded: true } })
        toast('Backup restored')
      }
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  return (
    <Page title="Settings" back="/">
      <Section title="Appearance">
        <Card className="!py-2">
          <Label group label="Theme">
            <Segmented value={d.prefs.theme} onChange={(v: Prefs['theme']) => setPrefs({ theme: v })}
              options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }, { value: 'system', label: 'System' }]} />
          </Label>
          <Label label="Default match format">
            <Select value={d.prefs.defaultFormat} onChange={(v: Format) => setPrefs({ defaultFormat: v })} options={FORMATS.map((f) => ({ value: f.id, label: f.label }))} />
          </Label>
        </Card>
      </Section>

      <Section title="Tactics board">
        <Card className="!py-1">
          <Toggle checked={d.prefs.showLabels} onChange={(v) => setPrefs({ showLabels: v })} label="Show position labels" />
          <Toggle checked={d.prefs.showRing} onChange={(v) => setPrefs({ showRing: v })} label="Show inner circle" hint="The 30-yard ring used for fielding restrictions" />
          <Label label="Marker text">
            <Select value={d.prefs.markerText} onChange={(v: Prefs['markerText']) => setPrefs({ markerText: v })}
              options={[{ value: 'position', label: 'Position code (e.g. 1S, MW)' }, { value: 'player', label: 'Player name' }, { value: 'number', label: 'Jersey number' }]} />
          </Label>
        </Card>
      </Section>

      <RulesEditor rules={d.rules} />

      <Section title="Your data">
        <Card>
          <p className="text-sm text-muted">
            {d.teams.length} teams · {d.teams.reduce((n, t) => n + t.players.length, 0)} players · {d.formations.length} formations · {d.battingPlans.length} batting plans ·{' '}
            {d.bowlingProfiles.length} bowling profiles · {d.overPlans.length} over plans · {d.scenarios.length} scenarios · {d.matchPlans.length} match plans
          </p>
          <p className="mt-1 text-xs text-muted">Using {(size / 1024).toFixed(0)} KB of on-device storage.</p>
          <div className="mt-4 grid gap-2">
            <Button icon={<Download size={18} />} disabled={busy} onClick={doExport}>Export backup (JSON)</Button>
            <Button icon={<Upload size={18} />} onClick={() => fileRef.current?.click()}>Restore from backup</Button>
            <input ref={fileRef} type="file" accept="application/json,.json,text/plain" hidden onChange={(e) => { doImport(e.target.files?.[0]); e.target.value = '' }} />
            <Button icon={<RotateCcw size={18} />} onClick={async () => {
              if (await confirmDialog({ title: 'Reload the example data?', text: 'Your teams, fields and plans are replaced by the examples. Export a backup first if you want to keep them.', confirm: 'Reload examples', danger: true })) {
                resetToExamples()
                toast('Example data loaded')
              }
            }}>Reset to example data</Button>
            <Button variant="danger" icon={<Trash2 size={18} />} onClick={async () => {
              if (await confirmDialog({ title: 'Delete all data?', text: 'Every team, player, formation and plan on this device is permanently deleted. This cannot be undone.', confirm: 'Delete everything', danger: true })) {
                deleteEverything()
                toast('All data deleted')
              }
            }}>Delete all local data</Button>
          </div>
        </Card>
      </Section>

      <Section title="About and privacy">
        <Card>
          <div className="flex items-center gap-3">
            <ShieldCheck size={24} className="text-accent" />
            <div>
              <p className="font-semibold">Cricket Strategy {APP_VERSION}</p>
              <p className="text-xs text-muted">A personal cricket tactics board and match planner</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-muted">
            <li>Everything you create is stored only on this device. There is no account, no server and no analytics.</li>
            <li>The app works fully offline and does not request internet access.</li>
            <li>Backups are plain JSON files that you choose where to save or send.</li>
            <li>Field restriction checks are a planning aid, not an official interpretation of the Laws or of any competition&apos;s playing conditions.</li>
          </ul>
        </Card>
      </Section>
    </Page>
  )
}

function RulesEditor({ rules }: { rules: RuleSet }) {
  const [fmt, setFmt] = useState<'t20' | 'odi' | 'local'>('t20')
  const save = (r: RuleSet) => setData((d) => ({ ...d, rules: r }))
  const list = rules[fmt]
  const setPhase = (i: number, patch: Partial<RulePhase>) => save({ ...rules, [fmt]: list.map((p, j) => (j === i ? { ...p, ...patch } : p)) })
  const num = (v: string, lo: number, hi: number) => Math.min(hi, Math.max(lo, parseInt(v) || lo))
  return (
    <Section title="Fielding restriction rules">
      <Card>
        <p className="mb-3 text-sm text-muted">The board warns when a field breaks these limits. Defaults follow ICC men&apos;s internationals; change them to match your league.</p>
        <Segmented className="mb-3" value={fmt} onChange={setFmt} options={[{ value: 't20', label: 'T20' }, { value: 'odi', label: 'ODI' }, { value: 'local', label: 'Club' }]} />
        <div className="space-y-2">
          <div className="grid grid-cols-[1fr_1fr_1.2fr_auto] gap-2 px-1 text-[11px] text-muted"><span>From over</span><span>To over</span><span>Max outside</span><span className="w-9" /></div>
          {list.map((p, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_1.2fr_auto] items-center gap-2">
              <Input className="!h-10" type="number" inputMode="numeric" value={p.from} onChange={(e) => setPhase(i, { from: num(e.target.value, 1, 200) })} aria-label="From over" />
              <Input className="!h-10" type="number" inputMode="numeric" value={p.to} onChange={(e) => setPhase(i, { to: num(e.target.value, 1, 200) })} aria-label="To over" />
              <Input className="!h-10" type="number" inputMode="numeric" value={p.maxOutside} onChange={(e) => setPhase(i, { maxOutside: num(e.target.value, 0, 9) })} aria-label="Maximum fielders outside the circle" />
              <button type="button" aria-label="Remove phase" disabled={list.length < 2} className="h-9 w-9 text-muted disabled:opacity-30"
                onClick={() => save({ ...rules, [fmt]: list.filter((_, j) => j !== i) })}>×</button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => { const last = list[list.length - 1]; save({ ...rules, [fmt]: [...list, { from: last.to + 1, to: last.to + 10, maxOutside: 5 }] }) }}>Add phase</Button>
          <Button size="sm" variant="ghost" onClick={() => save({ ...rules, [fmt]: structuredClone(DEFAULT_RULES[fmt]) })}>Restore defaults</Button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Label label="Max behind square (leg)" hint="Law 28.4: 2">
            <Input type="number" inputMode="numeric" value={rules.maxBehindSquareLeg} onChange={(e) => save({ ...rules, maxBehindSquareLeg: num(e.target.value, 0, 9) })} />
          </Label>
          <Label label="Max on leg side (ODI/T20)" hint="ICC: 5">
            <Input type="number" inputMode="numeric" value={rules.maxLegSideLimitedOvers} onChange={(e) => save({ ...rules, maxLegSideLimitedOvers: num(e.target.value, 0, 9) })} />
          </Label>
        </div>
      </Card>
    </Section>
  )
}
