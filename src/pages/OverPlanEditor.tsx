import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { EditorMenu, Saved } from '../components/editor'
import { Badge, Card, Empty, Input, Label, Page, Section, Select, TextArea } from '../components/ui'
import { BOWLING_STYLES, FORMATS } from '../lib/cricket'
import { bowlerQuota, checkOverPlan, phaseOf } from '../lib/overs'
import { patchItem, useData } from '../lib/store'
import type { Format, OverPlan, OverSlot } from '../lib/types'
import { cx } from '../lib/util'

export default function OverPlanEditor() {
  const { id } = useParams()
  const { overPlans, bowlingProfiles, formations, rules } = useData()
  const o = overPlans.find((x) => x.id === id)
  if (!o) return <Page title="Over plan" back="/plans/bowling"><Empty title="This plan no longer exists" /></Page>

  const set = (patch: Partial<OverPlan>) => patchItem('overPlans', o.id, patch)
  const setSlot = (over: number, patch: Partial<OverSlot>) => {
    const exists = o.slots.some((s) => s.over === over)
    const slots = exists ? o.slots.map((s) => (s.over === over ? { ...s, ...patch } : s)) : [...o.slots, { over, intent: '', ...patch }]
    set({ slots })
  }
  const setOvers = (n: number) => {
    const overs = Math.min(90, Math.max(1, n))
    const slots = Array.from({ length: overs }, (_, i) => o.slots.find((s) => s.over === i + 1) ?? { over: i + 1, intent: '' })
    set({ overs, slots })
  }

  const names = new Map(bowlingProfiles.map((b) => [b.id, b.bowlerName]))
  const check = checkOverPlan(o, names)
  const quota = bowlerQuota(o.format, o.overs)
  const slotFor = (n: number) => o.slots.find((s) => s.over === n) ?? { over: n, intent: '' }

  return (
    <Page title={o.name} subtitle={<Saved />} back="/plans/bowling"
      actions={<EditorMenu collection="overPlans" id={o.id} title={o.name} path="/overs" backTo="/plans/bowling" />}>
      <Section title="Plan">
        <Label label="Name"><Input value={o.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} /></Label>
        <div className="grid grid-cols-2 gap-3">
          <Label label="Format">
            <Select value={o.format} onChange={(v: Format) => set({ format: v })} options={FORMATS.map((f) => ({ value: f.id, label: f.label }))} />
          </Label>
          <Label label="Overs">
            <Input type="number" inputMode="numeric" min={1} max={90} value={o.overs} onChange={(e) => setOvers(parseInt(e.target.value) || 1)} />
          </Label>
        </div>
      </Section>

      <Section title="Bowler workload">
        <Card>
          {bowlingProfiles.length === 0 ? (
            <p className="text-sm text-muted">Create bowling profiles first, then assign them to overs. <Link className="text-accent underline" to="/plans/bowling">Bowling</Link></p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {bowlingProfiles.filter((b) => check.counts.has(b.id)).map((b) => {
                const n = check.counts.get(b.id) ?? 0
                return <Badge key={b.id} tone={quota !== null && n > quota ? 'danger' : 'accent'}>{b.bowlerName}: {n}{quota !== null ? `/${quota}` : ''}</Badge>
              })}
              {check.counts.size === 0 && <p className="text-sm text-muted">No overs assigned yet.</p>}
            </div>
          )}
          {check.issues.length ? (
            <ul className="mt-3 space-y-1">{check.issues.map((i) => <li key={i} className="flex gap-2 text-sm text-warn"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{i}</li>)}</ul>
          ) : check.counts.size > 0 ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-accent"><CheckCircle2 size={16} />Workload is within the usual limits.</p>
          ) : null}
          {quota !== null && <p className="mt-2 text-xs text-muted">Limit shown is the usual one-fifth of the overs (4 in T20, 10 in ODIs). Check your competition rules.</p>}
        </Card>
      </Section>

      <Section title="Over by over">
        <div className="space-y-2">
          {Array.from({ length: o.overs }, (_, i) => {
            const n = i + 1
            const s = slotFor(n)
            const phase = phaseOf(o.format, n, o.overs, rules)
            const prevPhase = n > 1 ? phaseOf(o.format, n - 1, o.overs, rules) : ''
            const bad = check.consecutive.has(n)
            const prof = bowlingProfiles.find((b) => b.id === s.profileId)
            return (
              <div key={n}>
                {phase && phase !== prevPhase && <p className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wider text-accent">{phase}</p>}
                <div className={cx('rounded-xl border bg-surface p-2.5', bad ? 'border-warn' : 'border-line')}>
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-sm font-bold tabular-nums">{n}</span>
                    <Select className="!h-9 flex-1 text-sm" value={s.profileId ?? ''} onChange={(v) => setSlot(n, { profileId: v || undefined })}
                      options={[{ value: '', label: 'Bowler…' }, ...bowlingProfiles.map((b) => ({ value: b.id, label: `${b.bowlerName} (${BOWLING_STYLES[b.style].replace(/Right-arm |Left-arm /, (m) => (m.startsWith('R') ? 'R ' : 'L '))})` }))]} />
                  </div>
                  <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
                    <Input className="!h-9 text-sm" value={s.intent} maxLength={80} placeholder={prof ? 'Intent for this over' : 'Intent'} onChange={(e) => setSlot(n, { intent: e.target.value })} />
                    <Select className="!h-9 max-w-[9.5rem] text-sm" value={s.formationId ?? ''} onChange={(v) => setSlot(n, { formationId: v || undefined })}
                      options={[{ value: '', label: 'Field…' }, ...formations.map((f) => ({ value: f.id, label: f.name }))]} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </Section>

      <Section title="Notes">
        <TextArea value={o.notes} maxLength={1000} onChange={(e) => set({ notes: e.target.value })} placeholder="Plan B if a bowler is expensive, who bowls if it rains…" />
      </Section>
    </Page>
  )
}
