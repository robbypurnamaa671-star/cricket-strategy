import { useParams } from 'react-router'
import { EditorMenu, Saved } from '../components/editor'
import { PlayerLink } from '../components/PlayerLink'
import { Card, Empty, Input, Label, Page, Section, Segmented, Select, TextArea } from '../components/ui'
import { ZonePicker } from '../components/ZonePicker'
import { BATTING_ROLES, FORMATS, ZONES } from '../lib/cricket'
import { patchItem, useData } from '../lib/store'
import type { BattingPlan, BattingRole, Format, Hand } from '../lib/types'

export default function BattingEditor() {
  const { id } = useParams()
  const { battingPlans } = useData()
  const p = battingPlans.find((x) => x.id === id)
  if (!p) return <Page title="Batting plan" back="/plans/batting"><Empty title="This plan no longer exists" /></Page>
  const set = (patch: Partial<BattingPlan>) => patchItem('battingPlans', p.id, patch)

  return (
    <Page title={p.title || 'Batting plan'} subtitle={<Saved />} back="/plans/batting"
      actions={<EditorMenu collection="battingPlans" id={p.id} title={p.title || 'Batting plan'} path="/batting" backTo="/plans/batting" />}>
      <Section title="Batter">
        <Label label="Plan title"><Input value={p.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Opener vs swing bowling" /></Label>
        <PlayerLink teamId={p.teamId} playerId={p.playerId} onChange={(teamId, pl) => set({ teamId, playerId: pl?.id, ...(pl ? { batterName: pl.name, hand: pl.bat } : {}) })} />
        <Label label="Batter name"><Input value={p.batterName} maxLength={40} onChange={(e) => set({ batterName: e.target.value })} /></Label>
        <div className="grid grid-cols-2 gap-3">
          <Label group label="Bats">
            <Segmented value={p.hand} onChange={(v: Hand) => set({ hand: v })} options={[{ value: 'R', label: 'Right' }, { value: 'L', label: 'Left' }]} />
          </Label>
          <Label label="Preferred position">
            <Select value={String(p.position)} onChange={(v) => set({ position: Number(v) })} options={Array.from({ length: 11 }, (_, i) => ({ value: String(i + 1), label: `No. ${i + 1}` }))} />
          </Label>
        </div>
        <Label label="Batting role" hint={BATTING_ROLES[p.role].hint}>
          <Select value={p.role} onChange={(v: BattingRole) => set({ role: v })} options={(Object.keys(BATTING_ROLES) as BattingRole[]).map((k) => ({ value: k, label: BATTING_ROLES[k].label }))} />
        </Label>
        <Label label="Format">
          <Select value={p.format} onChange={(v: Format | 'any') => set({ format: v })} options={[{ value: 'any', label: 'Any format' }, ...FORMATS.map((f) => ({ value: f.id, label: f.label }))]} />
        </Label>
      </Section>

      <Section title="Approach by phase">
        <Label label={p.format === 'test' ? 'First session / new ball' : 'Powerplay'}>
          <TextArea value={p.powerplay} maxLength={800} onChange={(e) => set({ powerplay: e.target.value })} placeholder="How to play the new ball and the fielding restrictions" />
        </Label>
        <Label label={p.format === 'test' ? 'Middle sessions / older ball' : 'Middle overs'}>
          <TextArea value={p.middle} maxLength={800} onChange={(e) => set({ middle: e.target.value })} placeholder="Rotating strike, targeting bowlers, handling spin" />
        </Label>
        <Label label={p.format === 'test' ? 'Declaration push / batting with the tail' : 'Death overs'}>
          <TextArea value={p.death} maxLength={800} onChange={(e) => set({ death: e.target.value })} placeholder="Boundary options, matchups, running hard" />
        </Label>
      </Section>

      <Section title="Preferred scoring areas">
        <Card>
          <ZonePicker value={p.zones} hand={p.hand} onChange={(zones) => set({ zones })} />
          <p className="mt-2 text-center text-xs text-muted">
            {p.zones.length ? ZONES.filter((z) => p.zones.includes(z.id)).map((z) => z.label).join(', ') : 'Tap the areas this batter scores in most.'}
          </p>
        </Card>
      </Section>

      <Section title="Strengths and weaknesses">
        <Label label="Strengths"><TextArea value={p.strengths} maxLength={600} onChange={(e) => set({ strengths: e.target.value })} /></Label>
        <Label label="Weaknesses / how bowlers attack them"><TextArea value={p.weaknesses} maxLength={600} onChange={(e) => set({ weaknesses: e.target.value })} /></Label>
        <Label label="Other notes"><TextArea value={p.notes} maxLength={800} onChange={(e) => set({ notes: e.target.value })} /></Label>
      </Section>
    </Page>
  )
}
