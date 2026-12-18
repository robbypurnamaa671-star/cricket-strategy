// Core data model. Everything here is persisted locally (see storage.ts).

export type Format = 'test' | 'odi' | 't20' | 'local'
export type Hand = 'R' | 'L'

export type PlayerRole = 'batter' | 'bowler' | 'all-rounder' | 'wicketkeeper' | 'keeper-batter'

export type BowlingStyle =
  | 'none'
  | 'rf' // right-arm fast
  | 'lf' // left-arm fast
  | 'rm' // right-arm medium
  | 'lm' // left-arm medium
  | 'rob' // right-arm off-spin
  | 'sla' // left-arm orthodox spin
  | 'leg' // leg-spin
  | 'lws' // left-arm wrist spin

export interface Player {
  id: string
  name: string
  jersey: string
  role: PlayerRole
  bat: Hand
  bowl: BowlingStyle
  notes: string
}

/** A saved team combination. `xi` is ordered: index 0 opens the batting. */
export interface Lineup {
  id: string
  name: string
  xi: string[]
  reserves: string[]
}

export interface Team {
  id: string
  name: string
  shortName: string
  color: string
  logo?: string // small data URL, resized on import
  players: Player[]
  captainId?: string
  keeperId?: string
  lineups: Lineup[]
  activeLineupId?: string
  createdAt: number
  updatedAt: number
}

export type FormationCategory =
  | 'defensive'
  | 'attacking'
  | 'powerplay'
  | 'middle'
  | 'death'
  | 'spin'
  | 'pace'
  | 'boundary'
  | 'custom'

/** One marker on the field. x/y are normalised 0..1 across the ground's bounding square. */
export interface Fielder {
  id: string
  label: string
  autoLabel: boolean // relabel from nearest named position after a drag
  x: number
  y: number
  kind: 'fielder' | 'bowler' | 'keeper'
  playerId?: string
  note?: string
}

export interface Formation {
  id: string
  name: string
  category: FormationCategory
  description: string
  format: Format | 'any'
  hand: Hand // batter the field is set for; markers are stored as displayed
  teamId?: string
  fielders: Fielder[]
  builtIn?: boolean
  createdAt: number
  updatedAt: number
  lastUsedAt?: number
}

export type BattingRole = 'opener' | 'aggressive' | 'anchor' | 'middle' | 'finisher' | 'all-rounder' | 'tail'

export type Zone = 'third-man' | 'point' | 'cover' | 'long-off' | 'long-on' | 'mid-wicket' | 'square-leg' | 'fine-leg'

export interface BattingPlan {
  id: string
  title: string
  teamId?: string
  playerId?: string
  batterName: string
  hand: Hand
  position: number // preferred batting position 1..11
  role: BattingRole
  format: Format | 'any'
  powerplay: string
  middle: string
  death: string
  zones: Zone[]
  strengths: string
  weaknesses: string
  notes: string
  createdAt: number
  updatedAt: number
}

export type BowlingRole = 'new-ball' | 'enforcer' | 'containing' | 'wicket-taker' | 'death' | 'part-time' | 'holding-spinner' | 'attacking-spinner'
export type Line = 'off-stump' | 'outside-off' | 'wide-outside-off' | 'stumps' | 'leg-stump' | 'body'
export type Length = 'yorker' | 'full' | 'good' | 'back-of-length' | 'short' | 'mixed'

export interface BowlingProfile {
  id: string
  teamId?: string
  playerId?: string
  bowlerName: string
  style: BowlingStyle
  role: BowlingRole
  line: Line
  length: Length
  variations: string[]
  powerplay: string
  middle: string
  death: string
  defensive: string
  attacking: string
  targets: string
  notes: string
  createdAt: number
  updatedAt: number
}

export interface OverSlot {
  over: number // 1-based
  profileId?: string
  intent: string
  formationId?: string
}

export interface OverPlan {
  id: string
  name: string
  format: Format
  overs: number
  teamId?: string
  slots: OverSlot[]
  notes: string
  createdAt: number
  updatedAt: number
}

export type ScenarioType =
  | 'defend-low'
  | 'chase-high'
  | 'protect-boundaries'
  | 'early-wickets'
  | 'aggressive-batter'
  | 'vs-spin'
  | 'vs-pace'
  | 'build-innings'
  | 'accelerate'
  | 'custom'

export interface Scenario {
  id: string
  title: string
  type: ScenarioType
  format: Format
  side: 'batting' | 'bowling'
  // situation
  score: string
  target: string
  overs: string
  wickets: string
  situation: string
  objective: string
  strategy: string
  battingPlanIds: string[]
  bowlingProfileIds: string[]
  formationId?: string
  coachingNotes: string
  example?: boolean
  createdAt: number
  updatedAt: number
}

export interface MatchPlan {
  id: string
  title: string
  opponent: string
  format: Format
  date: string
  venue: string
  teamId?: string
  lineupId?: string
  battingOrder: string[] // player ids, copied from lineup then adjustable per match
  overPlanId?: string
  bowlingNotes: string
  formationIds: string[]
  scenarioIds: string[]
  opponentNotes: string
  conditions: string
  tacticalNotes: string
  archived: boolean
  createdAt: number
  updatedAt: number
}

export interface RulePhase {
  from: number
  to: number
  maxOutside: number
}

/** Editable fielding-restriction presets. Defaults follow ICC men's internationals. */
export interface RuleSet {
  odi: RulePhase[]
  t20: RulePhase[]
  local: RulePhase[]
  maxBehindSquareLeg: number // Law 28.4, all formats
  maxLegSideLimitedOvers: number // ICC ODI/T20I playing conditions
}

export interface Prefs {
  theme: 'dark' | 'light' | 'system'
  defaultFormat: Format
  showLabels: boolean
  showRing: boolean
  markerText: 'position' | 'player' | 'number'
  bookmarks: string[]
  onboarded: boolean
}

export interface AppData {
  version: number
  prefs: Prefs
  rules: RuleSet
  teams: Team[]
  formations: Formation[]
  battingPlans: BattingPlan[]
  bowlingProfiles: BowlingProfile[]
  overPlans: OverPlan[]
  scenarios: Scenario[]
  matchPlans: MatchPlan[]
}

export type CollectionKey = 'teams' | 'formations' | 'battingPlans' | 'bowlingProfiles' | 'overPlans' | 'scenarios' | 'matchPlans'
