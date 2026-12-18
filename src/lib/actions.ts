// Creators for new records. Each returns the new id after saving it.
import { defaultField } from './field'
import { getData, getItem, upsert } from './store'
import type {
  BattingPlan, BowlingProfile, Formation, FormationCategory, Format, MatchPlan, OverPlan, Scenario, ScenarioType, Team,
} from './types'
import { uid } from './util'
import { SCENARIO_TYPES, TEAM_COLORS } from './cricket'

export function createFormation(o: { name: string; category: FormationCategory; format: Format | 'any'; fromId?: string; description?: string }): string {
  const src = getItem('formations', o.fromId)
  const t = Date.now()
  const f: Formation = {
    id: uid(),
    name: o.name.trim() || 'New formation',
    category: o.category,
    format: o.format,
    description: o.description ?? '',
    hand: src?.hand ?? 'R',
    teamId: src?.teamId,
    fielders: src ? src.fielders.map((x) => ({ ...x, id: uid() })) : defaultField('R'),
    createdAt: t,
    updatedAt: t,
    lastUsedAt: t,
  }
  upsert('formations', f)
  return f.id
}

export function createTeam(name: string): string {
  const t = Date.now()
  const n = getData().teams.length
  const team: Team = {
    id: uid(),
    name: name.trim() || 'New team',
    shortName: name.trim().slice(0, 3).toUpperCase(),
    color: TEAM_COLORS[n % TEAM_COLORS.length],
    players: [],
    lineups: [{ id: uid(), name: 'Playing XI', xi: [], reserves: [] }],
    createdAt: t,
    updatedAt: t,
  }
  team.activeLineupId = team.lineups[0].id
  upsert('teams', team)
  return team.id
}

export function createBattingPlan(teamId?: string): string {
  const t = Date.now()
  const p: BattingPlan = {
    id: uid(), title: 'New batting plan', teamId, batterName: '', hand: 'R', position: 1, role: 'opener', format: getData().prefs.defaultFormat,
    powerplay: '', middle: '', death: '', zones: [], strengths: '', weaknesses: '', notes: '', createdAt: t, updatedAt: t,
  }
  upsert('battingPlans', p)
  return p.id
}

export function createBowlingProfile(teamId?: string): string {
  const t = Date.now()
  const p: BowlingProfile = {
    id: uid(), teamId, bowlerName: 'New bowler', style: 'rm', role: 'containing', line: 'off-stump', length: 'good', variations: [],
    powerplay: '', middle: '', death: '', defensive: '', attacking: '', targets: '', notes: '', createdAt: t, updatedAt: t,
  }
  upsert('bowlingProfiles', p)
  return p.id
}

export function createOverPlan(format: Format, overs: number): string {
  const t = Date.now()
  const p: OverPlan = {
    id: uid(), name: `${overs}-over bowling plan`, format, overs,
    slots: Array.from({ length: overs }, (_, i) => ({ over: i + 1, intent: '' })),
    notes: '', createdAt: t, updatedAt: t,
  }
  upsert('overPlans', p)
  return p.id
}

export function createScenario(type: ScenarioType = 'custom'): string {
  const t = Date.now()
  const s: Scenario = {
    id: uid(), title: SCENARIO_TYPES[type].label, type, format: getData().prefs.defaultFormat, side: SCENARIO_TYPES[type].side,
    score: '', target: '', overs: '', wickets: '', situation: '', objective: '', strategy: '',
    battingPlanIds: [], bowlingProfileIds: [], coachingNotes: '', createdAt: t, updatedAt: t,
  }
  upsert('scenarios', s)
  return s.id
}

export function createMatchPlan(): string {
  const t = Date.now()
  const d = getData()
  const active = (t: (typeof d.teams)[number]) => t.lineups.find((l) => l.id === t.activeLineupId) ?? t.lineups[0]
  // prefer a team that already has a full XI picked
  const team = d.teams.find((t) => active(t)?.xi.length === 11) ?? d.teams[0]
  const lineup = team ? active(team) : undefined
  const m: MatchPlan = {
    id: uid(), title: 'New match plan', opponent: '', format: d.prefs.defaultFormat, date: '', venue: '',
    teamId: team?.id, lineupId: lineup?.id, battingOrder: lineup?.xi.slice() ?? [],
    bowlingNotes: '', formationIds: [], scenarioIds: [], opponentNotes: '', conditions: '', tacticalNotes: '',
    archived: false, createdAt: t, updatedAt: t,
  }
  upsert('matchPlans', m)
  return m.id
}
