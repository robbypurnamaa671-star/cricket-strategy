// Local persistence. All data lives in one localStorage key (it is small: text and
// normalised coordinates), with a mirror copy of the last good save. IndexedDB is not
// needed at this size; team logos are resized to 128 px before they are stored.
import { DATA_VERSION, DEFAULT_PREFS, createDefaultData } from './defaults'
import { DEFAULT_RULES } from './field'
import type { AppData, CollectionKey, RulePhase, RuleSet } from './types'
import { uid } from './util'

export const STORAGE_KEY = 'cricket-strategy:data'
const BACKUP_KEY = STORAGE_KEY + ':backup'
const CORRUPT_KEY = STORAGE_KEY + ':corrupt'

export const COLLECTIONS: CollectionKey[] = ['teams', 'formations', 'battingPlans', 'bowlingProfiles', 'overPlans', 'scenarios', 'matchPlans']

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Fill missing or wrongly typed fields from a template; keeps unknown optional fields. */
function shape<T extends Obj>(raw: unknown, template: T): T | null {
  if (!isObj(raw)) return null
  const out: Obj = { ...raw }
  for (const [k, def] of Object.entries(template)) {
    const v = raw[k]
    if (Array.isArray(def)) out[k] = Array.isArray(v) ? v : def.slice()
    else if (def === undefined) continue
    else if (typeof v !== typeof def) out[k] = def
  }
  if (typeof out.id !== 'string' || !out.id) out.id = uid()
  return out as T
}

const now = () => Date.now()
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const clamp01 = (v: unknown) => Math.min(1, Math.max(0, num(v, 0.5)))

const TEMPLATES: Record<CollectionKey, () => Obj> = {
  teams: () => ({ id: '', name: 'Team', shortName: '', color: '#16a34a', players: [], lineups: [], createdAt: now(), updatedAt: now() }),
  formations: () => ({ id: '', name: 'Formation', category: 'custom', description: '', format: 'any', hand: 'R', fielders: [], createdAt: now(), updatedAt: now() }),
  battingPlans: () => ({ id: '', title: 'Batting plan', batterName: '', hand: 'R', position: 1, role: 'opener', format: 'any', powerplay: '', middle: '', death: '', zones: [], strengths: '', weaknesses: '', notes: '', createdAt: now(), updatedAt: now() }),
  bowlingProfiles: () => ({ id: '', bowlerName: 'Bowler', style: 'rm', role: 'containing', line: 'off-stump', length: 'good', variations: [], powerplay: '', middle: '', death: '', defensive: '', attacking: '', targets: '', notes: '', createdAt: now(), updatedAt: now() }),
  overPlans: () => ({ id: '', name: 'Over plan', format: 't20', overs: 20, slots: [], notes: '', createdAt: now(), updatedAt: now() }),
  scenarios: () => ({ id: '', title: 'Scenario', type: 'custom', format: 't20', side: 'batting', score: '', target: '', overs: '', wickets: '', situation: '', objective: '', strategy: '', battingPlanIds: [], bowlingProfileIds: [], coachingNotes: '', createdAt: now(), updatedAt: now() }),
  matchPlans: () => ({ id: '', title: 'Match plan', opponent: '', format: 't20', date: '', venue: '', battingOrder: [], bowlingNotes: '', formationIds: [], scenarioIds: [], opponentNotes: '', conditions: '', tacticalNotes: '', archived: false, createdAt: now(), updatedAt: now() }),
}

function cleanItem(key: CollectionKey, raw: unknown): Obj | null {
  const item = shape(raw, TEMPLATES[key]())
  if (!item) return null
  if (key === 'formations') {
    item.fielders = (item.fielders as unknown[])
      .filter(isObj)
      .slice(0, 15)
      .map((f) => ({
        id: typeof f.id === 'string' ? f.id : uid(),
        label: typeof f.label === 'string' ? f.label : 'Fielder',
        autoLabel: f.autoLabel !== false,
        x: clamp01(f.x),
        y: clamp01(f.y),
        kind: f.kind === 'bowler' || f.kind === 'keeper' ? f.kind : 'fielder',
        playerId: typeof f.playerId === 'string' ? f.playerId : undefined,
        note: typeof f.note === 'string' ? f.note : undefined,
      }))
  }
  if (key === 'teams') {
    item.players = (item.players as unknown[])
      .map((p) => shape(p, { id: '', name: 'Player', jersey: '', role: 'batter', bat: 'R', bowl: 'none', notes: '' }))
      .filter(Boolean)
    const ids = new Set((item.players as Obj[]).map((p) => p.id))
    item.lineups = (item.lineups as unknown[])
      .map((l) => shape(l, { id: '', name: 'Lineup', xi: [], reserves: [] }))
      .filter(Boolean)
      .map((l) => ({ ...l!, xi: (l!.xi as string[]).filter((id) => ids.has(id)).slice(0, 11), reserves: (l!.reserves as string[]).filter((id) => ids.has(id)) }))
  }
  if (key === 'overPlans') {
    item.overs = Math.min(200, Math.max(1, Math.round(num(item.overs, 20))))
    item.slots = (item.slots as unknown[]).filter(isObj).map((s) => ({ ...s, over: Math.max(1, Math.round(num(s.over, 1))), intent: typeof s.intent === 'string' ? s.intent : '' }))
  }
  if (key === 'battingPlans') item.position = Math.min(11, Math.max(1, Math.round(num(item.position, 1))))
  return item
}

function cleanRules(raw: unknown): RuleSet {
  const base = structuredClone(DEFAULT_RULES)
  if (!isObj(raw)) return base
  const phases = (v: unknown, d: RulePhase[]) =>
    Array.isArray(v) && v.length && v.every((p) => isObj(p) && typeof p.from === 'number' && typeof p.to === 'number' && typeof p.maxOutside === 'number')
      ? (v as RulePhase[])
      : d
  return {
    odi: phases(raw.odi, base.odi),
    t20: phases(raw.t20, base.t20),
    local: phases(raw.local, base.local),
    maxBehindSquareLeg: num(raw.maxBehindSquareLeg, base.maxBehindSquareLeg),
    maxLegSideLimitedOvers: num(raw.maxLegSideLimitedOvers, base.maxLegSideLimitedOvers),
  }
}

/** Validate and repair anything that claims to be app data. Throws if it is not recognisable at all. */
export function sanitize(raw: unknown): AppData {
  if (!isObj(raw)) throw new Error('Not a Cricket Strategy data file')
  if (!COLLECTIONS.some((k) => Array.isArray(raw[k]))) throw new Error('This file does not contain Cricket Strategy data')
  const prefs = { ...DEFAULT_PREFS, ...(isObj(raw.prefs) ? raw.prefs : {}) } as AppData['prefs']
  if (!Array.isArray(prefs.bookmarks)) prefs.bookmarks = []
  const data: AppData = {
    version: DATA_VERSION,
    prefs,
    rules: cleanRules(raw.rules),
    teams: [], formations: [], battingPlans: [], bowlingProfiles: [], overPlans: [], scenarios: [], matchPlans: [],
  }
  for (const k of COLLECTIONS) {
    const list = Array.isArray(raw[k]) ? (raw[k] as unknown[]) : []
    const seen = new Set<string>()
    const cleaned: Obj[] = []
    for (const it of list) {
      const c = cleanItem(k, it)
      if (!c || seen.has(c.id as string)) continue
      seen.add(c.id as string)
      cleaned.push(c)
    }
    ;(data as unknown as Record<string, Obj[]>)[k] = cleaned
  }
  return data
}

export interface LoadResult {
  data: AppData
  recovered: 'none' | 'backup' | 'reset'
}

export function loadData(): LoadResult {
  let text: string | null = null
  try {
    text = localStorage.getItem(STORAGE_KEY)
  } catch {
    return { data: createDefaultData(), recovered: 'none' }
  }
  if (!text) return { data: createDefaultData(), recovered: 'none' }
  try {
    return { data: sanitize(JSON.parse(text)), recovered: 'none' }
  } catch {
    try {
      localStorage.setItem(CORRUPT_KEY, text)
    } catch { /* storage full; nothing more to do */ }
    try {
      const b = localStorage.getItem(BACKUP_KEY)
      if (b) return { data: sanitize(JSON.parse(b)), recovered: 'backup' }
    } catch { /* fall through */ }
    return { data: createDefaultData(), recovered: 'reset' }
  }
}

let lastGood: string | null = null

export function saveData(data: AppData): boolean {
  try {
    const text = JSON.stringify(data)
    if (text === lastGood) return true
    localStorage.setItem(STORAGE_KEY, text)
    // mirror copy: if the main key is ever damaged, the last good save is still here
    try {
      localStorage.setItem(BACKUP_KEY, text)
    } catch { /* backup is best effort */ }
    lastGood = text
    return true
  } catch {
    return false
  }
}

export function clearAllStorage() {
  for (const k of [STORAGE_KEY, BACKUP_KEY, CORRUPT_KEY]) {
    try {
      localStorage.removeItem(k)
    } catch { /* ignore */ }
  }
  lastGood = null
}

export function exportPayload(data: AppData) {
  return JSON.stringify({ app: 'cricket-strategy', exportedAt: new Date().toISOString(), ...data }, null, 2)
}

export function parseImport(text: string): AppData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('The file is not valid JSON')
  }
  return sanitize(raw)
}
