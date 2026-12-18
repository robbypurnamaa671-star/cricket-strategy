import { ChevronRight } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { EditorMenu, Saved } from '../components/editor'
import { FormationThumb } from '../components/FormationCard'
import { Badge, Card, Chip, Empty, Input, Label, Page, Section, Segmented, Select, TextArea } from '../components/ui'
import { BATTING_ROLES, BOWLING_ROLES, FORMATS, SCENARIO_TYPES } from '../lib/cricket'
import { patchItem, useData } from '../lib/store'
import type { Format, Scenario, ScenarioType } from '../lib/types'

export default function ScenarioEditor() {
  const { id } = useParams()
  const nav = useNavigate()
  const { scenarios, battingPlans, bowlingProfiles, formations } = useData()
  const s = scenarios.find((x) => x.id === id)
  if (!s) return <Page title="Scenario" back="/plans/scenarios"><Empty title="This scenario no longer exists" /></Page>
  const set = (patch: Partial<Scenario>) => patchItem('scenarios', s.id, patch)
  const formation = formations.find((f) => f.id === s.formationId)
  const toggle = (key: 'battingPlanIds' | 'bowlingProfileIds', pid: string) =>
    set({ [key]: s[key].includes(pid) ? s[key].filter((x) => x !== pid) : [...s[key], pid] } as Partial<Scenario>)

  return (
    <Page title={s.title || 'Scenario'} subtitle={s.example ? 'Example scenario · edits are saved' : <Saved />} back="/plans/scenarios"
      actions={<EditorMenu collection="scenarios" id={s.id} title={s.title || 'Scenario'} path="/scenario" backTo="/plans/scenarios" />}>
      <Section title="Scenario">
        <Label label="Title"><Input value={s.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} /></Label>
        <Label label="Type" hint={SCENARIO_TYPES[s.type].hint}>
          <Select value={s.type} onChange={(v: ScenarioType) => set({ type: v })} options={(Object.keys(SCENARIO_TYPES) as ScenarioType[]).map((k) => ({ value: k, label: SCENARIO_TYPES[k].label }))} />
        </Label>
        <div className="grid grid-cols-2 gap-3">
          <Label label="Format">
            <Select value={s.format} onChange={(v: Format) => set({ format: v })} options={FORMATS.map((f) => ({ value: f.id, label: f.short }))} />
          </Label>
          <Label group label="We are">
            <Segmented value={s.side} onChange={(v: 'batting' | 'bowling') => set({ side: v })} options={[{ value: 'batting', label: 'Batting' }, { value: 'bowling', label: 'Bowling' }]} />
          </Label>
        </div>
      </Section>

      <Section title="Match situation">
        <div className="grid grid-cols-2 gap-3">
          <Label label="Score"><Input value={s.score} maxLength={20} placeholder="e.g. 120/4" onChange={(e) => set({ score: e.target.value })} /></Label>
          <Label label="Target"><Input value={s.target} maxLength={20} placeholder="e.g. 185" onChange={(e) => set({ target: e.target.value })} /></Label>
          <Label label="Overs"><Input value={s.overs} maxLength={20} placeholder="e.g. 15 done, 5 left" onChange={(e) => set({ overs: e.target.value })} /></Label>
          <Label label="Wickets in hand"><Input value={s.wickets} maxLength={20} placeholder="e.g. 6" onChange={(e) => set({ wickets: e.target.value })} /></Label>
        </div>
        <Label label="Situation"><TextArea value={s.situation} maxLength={800} placeholder="Pitch, conditions, who is batting, momentum" onChange={(e) => set({ situation: e.target.value })} /></Label>
      </Section>

      <Section title="Plan">
        <Label label="Tactical objective"><TextArea value={s.objective} maxLength={600} placeholder="What does success look like?" onChange={(e) => set({ objective: e.target.value })} /></Label>
        <Label label={s.side === 'batting' ? 'Batting strategy' : 'Bowling strategy'}><TextArea rows={4} value={s.strategy} maxLength={1500} onChange={(e) => set({ strategy: e.target.value })} /></Label>
      </Section>

      {s.side === 'batting' ? (
        <Section title="Batting plans to use">
          {battingPlans.length === 0 ? <p className="text-sm text-muted">No batting plans yet.</p> : (
            <div className="flex flex-wrap gap-2">
              {battingPlans.map((b) => (
                <Chip key={b.id} active={s.battingPlanIds.includes(b.id)} onClick={() => toggle('battingPlanIds', b.id)}>
                  {b.batterName || b.title} <span className="text-xs opacity-70">· {BATTING_ROLES[b.role].label}</span>
                </Chip>
              ))}
            </div>
          )}
        </Section>
      ) : (
        <Section title="Bowlers to use">
          {bowlingProfiles.length === 0 ? <p className="text-sm text-muted">No bowling profiles yet.</p> : (
            <div className="flex flex-wrap gap-2">
              {bowlingProfiles.map((b) => (
                <Chip key={b.id} active={s.bowlingProfileIds.includes(b.id)} onClick={() => toggle('bowlingProfileIds', b.id)}>
                  {b.bowlerName} <span className="text-xs opacity-70">· {BOWLING_ROLES[b.role].label}</span>
                </Chip>
              ))}
            </div>
          )}
        </Section>
      )}

      <Section title="Fielding setup">
        <Select value={s.formationId ?? ''} onChange={(v) => set({ formationId: v || undefined })}
          options={[{ value: '', label: 'No field attached' }, ...formations.map((f) => ({ value: f.id, label: f.name }))]} />
        {formation && (
          <Card onClick={() => nav(`/board/${formation.id}`)} className="mt-3 flex items-center gap-3 !p-2">
            <FormationThumb f={formation} className="w-24" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{formation.name}</p>
              <p className="line-clamp-2 text-xs text-muted">{formation.description}</p>
              <Badge className="mt-1">Open on board</Badge>
            </div>
            <ChevronRight size={18} className="text-muted" />
          </Card>
        )}
      </Section>

      <Section title="Coaching notes">
        <TextArea rows={4} value={s.coachingNotes} maxLength={1500} onChange={(e) => set({ coachingNotes: e.target.value })} placeholder="Messages for the team talk, signals, plan B" />
      </Section>
    </Page>
  )
}
