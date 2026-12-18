import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { EditorMenu, Saved } from '../components/editor'
import { PlayerLink } from '../components/PlayerLink'
import { Button, Card, Chip, Empty, Input, Label, Page, Section, Select, TextArea } from '../components/ui'
import { BOWLING_ROLES, BOWLING_STYLES, LENGTHS, LINES, VARIATIONS, isSpin } from '../lib/cricket'
import { patchItem, useData } from '../lib/store'
import type { BowlingProfile, BowlingRole, BowlingStyle, Length, Line } from '../lib/types'

// Pitch map columns as seen from behind the bowler at a right-handed batter (off side on the left).
const MAP_LINES: Line[] = ['wide-outside-off', 'outside-off', 'off-stump', 'stumps', 'leg-stump', 'body']
const MAP_SHORT: Record<Line, string> = { 'wide-outside-off': 'Wide', 'outside-off': '4th', 'off-stump': 'Off', stumps: 'Stumps', 'leg-stump': 'Leg', body: 'Body' }
const MAP_LENGTHS: Length[] = ['yorker', 'full', 'good', 'back-of-length', 'short']

function PitchMap({ line, length, onPick }: { line: Line; length: Length; onPick: (l: Line, len: Length) => void }) {
  const cw = 40
  const rh = 34
  const x0 = 30
  const y0 = 20
  return (
    <svg viewBox={`0 0 ${x0 + cw * 6 + 10} ${y0 + rh * 5 + 24}`} className="mx-auto block w-full max-w-[320px]" role="grid" aria-label="Pitch map: tap to set line and length">
      <rect x={x0} y={y0} width={cw * 6} height={rh * 5} fill="#cdb27a" rx={4} />
      <text x={x0 + cw * 3} y={y0 + rh * 5 + 18} textAnchor="middle" fontSize={10} className="fill-current text-muted">Bowler&apos;s end ↓ · right-handed batter</text>
      {MAP_LENGTHS.map((len, r) =>
        MAP_LINES.map((ln, c) => {
          const on = ln === line && len === length
          return (
            <g key={ln + len} role="gridcell" aria-selected={on} aria-label={`${LINES[ln]}, ${LENGTHS[len]}`} style={{ cursor: 'pointer' }} onClick={() => onPick(ln, len)}>
              <rect x={x0 + c * cw + 1} y={y0 + r * rh + 1} width={cw - 2} height={rh - 2} rx={4}
                fill={on ? '#dc2626' : '#000'} fillOpacity={on ? 0.85 : 0.04} stroke={on ? '#fff' : 'transparent'} strokeWidth={2} />
              {on && <circle cx={x0 + c * cw + cw / 2} cy={y0 + r * rh + rh / 2} r={7} fill="#fff" />}
            </g>
          )
        }),
      )}
      {MAP_LENGTHS.map((len, r) => (
        <text key={len} x={x0 - 4} y={y0 + r * rh + rh / 2 + 3} textAnchor="end" fontSize={9} className="fill-current text-muted">
          {len === 'back-of-length' ? 'BoL' : len === 'good' ? 'Good' : LENGTHS[len]}
        </text>
      ))}
      {MAP_LINES.map((ln, c) => (
        <text key={ln} x={x0 + c * cw + cw / 2} y={y0 - 4} textAnchor="middle" fontSize={9} className="fill-current text-muted">{MAP_SHORT[ln]}</text>
      ))}
    </svg>
  )
}

export default function BowlingEditor() {
  const { id } = useParams()
  const { bowlingProfiles } = useData()
  const p = bowlingProfiles.find((x) => x.id === id)
  const [custom, setCustom] = useState('')
  if (!p) return <Page title="Bowling profile" back="/plans/bowling"><Empty title="This profile no longer exists" /></Page>
  const set = (patch: Partial<BowlingProfile>) => patchItem('bowlingProfiles', p.id, patch)
  const toggleVar = (v: string) => set({ variations: p.variations.includes(v) ? p.variations.filter((x) => x !== v) : [...p.variations, v] })
  const spin = isSpin(p.style)
  const suggested = VARIATIONS.filter((v) => (spin ? VARIATIONS.indexOf(v) >= 11 : VARIATIONS.indexOf(v) < 11))
  const extra = p.variations.filter((v) => !suggested.includes(v))

  return (
    <Page title={p.bowlerName || 'Bowling profile'} subtitle={<Saved />} back="/plans/bowling"
      actions={<EditorMenu collection="bowlingProfiles" id={p.id} title={p.bowlerName || 'Bowling profile'} path="/bowling" backTo="/plans/bowling" />}>
      <Section title="Bowler">
        <PlayerLink teamId={p.teamId} playerId={p.playerId}
          onChange={(teamId, pl) => set({ teamId, playerId: pl?.id, ...(pl ? { bowlerName: pl.name, ...(pl.bowl !== 'none' ? { style: pl.bowl } : {}) } : {}) })} />
        <Label label="Name"><Input value={p.bowlerName} maxLength={40} onChange={(e) => set({ bowlerName: e.target.value })} /></Label>
        <Label label="Bowling style">
          <Select value={p.style} onChange={(v: BowlingStyle) => set({ style: v })}
            options={(Object.keys(BOWLING_STYLES) as BowlingStyle[]).filter((k) => k !== 'none').map((k) => ({ value: k, label: BOWLING_STYLES[k] }))} />
        </Label>
        <Label label="Role" hint={BOWLING_ROLES[p.role].hint}>
          <Select value={p.role} onChange={(v: BowlingRole) => set({ role: v })} options={(Object.keys(BOWLING_ROLES) as BowlingRole[]).map((k) => ({ value: k, label: BOWLING_ROLES[k].label }))} />
        </Label>
      </Section>

      <Section title="Stock line and length">
        <Card>
          <PitchMap line={p.line} length={p.length} onPick={(line, length) => set({ line, length })} />
          <p className="mt-2 text-center text-sm font-medium">{LINES[p.line]} · {LENGTHS[p.length]}</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Select value={p.line} onChange={(v: Line) => set({ line: v })} options={(Object.keys(LINES) as Line[]).map((k) => ({ value: k, label: LINES[k] }))} />
            <Select value={p.length} onChange={(v: Length) => set({ length: v })} options={(Object.keys(LENGTHS) as Length[]).map((k) => ({ value: k, label: LENGTHS[k] }))} />
          </div>
          <p className="mt-2 text-xs text-muted">Mirror the line for a left-handed batter: &quot;outside off&quot; is then on the other side.</p>
        </Card>
      </Section>

      <Section title="Variations">
        <div className="flex flex-wrap gap-2">
          {[...suggested, ...extra].map((v) => <Chip key={v} active={p.variations.includes(v)} onClick={() => toggleVar(v)}>{v}</Chip>)}
        </div>
        <div className="mt-3 flex gap-2">
          <Input value={custom} maxLength={30} placeholder="Add your own variation" onChange={(e) => setCustom(e.target.value)} />
          <Button icon={<Plus size={16} />} disabled={!custom.trim()} onClick={() => { const v = custom.trim(); if (!p.variations.includes(v)) set({ variations: [...p.variations, v] }); setCustom('') }}>Add</Button>
        </div>
      </Section>

      <Section title="Plans by situation">
        <Label label="Powerplay overs"><TextArea value={p.powerplay} maxLength={800} onChange={(e) => set({ powerplay: e.target.value })} placeholder="New-ball plan, field, target length" /></Label>
        <Label label="Middle overs"><TextArea value={p.middle} maxLength={800} onChange={(e) => set({ middle: e.target.value })} /></Label>
        <Label label="Death overs"><TextArea value={p.death} maxLength={800} onChange={(e) => set({ death: e.target.value })} /></Label>
        <Label label="When defending"><TextArea value={p.defensive} maxLength={800} onChange={(e) => set({ defensive: e.target.value })} placeholder="Dry up runs: which line, which field" /></Label>
        <Label label="When attacking"><TextArea value={p.attacking} maxLength={800} onChange={(e) => set({ attacking: e.target.value })} placeholder="Wicket-taking plan and catchers" /></Label>
      </Section>

      <Section title="Targets and notes">
        <Label label="Target batters and matchups"><TextArea value={p.targets} maxLength={800} onChange={(e) => set({ targets: e.target.value })} /></Label>
        <Label label="Notes"><TextArea value={p.notes} maxLength={800} onChange={(e) => set({ notes: e.target.value })} /></Label>
        <p className="text-xs text-muted">Profiles record your plan, not a prediction. The app does not rate bowling effectiveness without real match data.</p>
      </Section>
    </Page>
  )
}
