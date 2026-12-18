// A tiny global store with autosave. Components read it with useData().
import { useSyncExternalStore } from 'react'
import { createDefaultData, createEmptyData } from './defaults'
import { clearAllStorage, loadData, saveData } from './storage'
import type { AppData, CollectionKey, Prefs } from './types'
import { uid } from './util'

const initial = loadData()
let state: AppData = initial.data
export const startupRecovery = initial.recovered
const listeners = new Set<() => void>()
let saveTimer: ReturnType<typeof setTimeout> | undefined
let saveFailed = false

function emit() {
  listeners.forEach((l) => l())
}

export function flushSave() {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = undefined
  const ok = saveData(state)
  if (ok !== !saveFailed) {
    saveFailed = !ok
    emit()
  }
}

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(flushSave, 250)
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSave)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushSave())
  // persist the first-run sample data straight away
  saveData(state)
}

export function getData() {
  return state
}

export function setData(updater: (d: AppData) => AppData) {
  state = updater(state)
  scheduleSave()
  emit()
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useData(): AppData {
  return useSyncExternalStore(subscribe, () => state)
}

export function useSaveFailed() {
  return useSyncExternalStore(subscribe, () => saveFailed)
}

type Item<K extends CollectionKey> = AppData[K][number]

export function setPrefs(patch: Partial<Prefs>) {
  setData((d) => ({ ...d, prefs: { ...d.prefs, ...patch } }))
}

export function getItem<K extends CollectionKey>(key: K, id: string | undefined): Item<K> | undefined {
  if (!id) return undefined
  return (state[key] as Item<K>[]).find((x) => x.id === id)
}

/** Insert or replace by id; newest first for inserts. */
export function upsert<K extends CollectionKey>(key: K, item: Item<K>) {
  const stamped = { ...item, updatedAt: Date.now() }
  setData((d) => {
    const list = d[key] as Item<K>[]
    const i = list.findIndex((x) => x.id === item.id)
    const next = i === -1 ? [stamped, ...list] : list.map((x, j) => (j === i ? stamped : x))
    return { ...d, [key]: next }
  })
}

export function patchItem<K extends CollectionKey>(key: K, id: string, patch: Partial<Item<K>>, touch = true) {
  setData((d) => ({
    ...d,
    [key]: (d[key] as Item<K>[]).map((x) => (x.id === id ? { ...x, ...patch, ...(touch ? { updatedAt: Date.now() } : {}) } : x)),
  }))
}

/** Copy an item with a new id and "(copy)" name. Returns the new id. */
export function duplicate<K extends CollectionKey>(key: K, id: string): string | undefined {
  const src = getItem(key, id)
  if (!src) return undefined
  const copy = structuredClone(src) as Item<K> & Record<string, unknown>
  const newId = uid()
  copy.id = newId
  copy.createdAt = Date.now()
  delete copy.builtIn
  delete copy.example
  for (const f of ['name', 'title'] as const) if (typeof copy[f] === 'string') copy[f] = `${copy[f]} (copy)`
  if (key === 'formations') {
    const fs = (copy as unknown as { fielders: { id: string }[] }).fielders
    fs.forEach((f) => (f.id = uid()))
  }
  if (key === 'matchPlans') (copy as unknown as { archived: boolean }).archived = false
  upsert(key, copy)
  return newId
}

/** Delete and remove every reference to the item so nothing points at a missing record. */
export function removeItem(key: CollectionKey, id: string) {
  setData((d) => {
    const n: AppData = { ...d, [key]: (d[key] as { id: string }[]).filter((x) => x.id !== id) }
    switch (key) {
      case 'teams':
        n.matchPlans = n.matchPlans.map((m) => (m.teamId === id ? { ...m, teamId: undefined, lineupId: undefined, battingOrder: [] } : m))
        n.battingPlans = n.battingPlans.map((p) => (p.teamId === id ? { ...p, teamId: undefined, playerId: undefined } : p))
        n.bowlingProfiles = n.bowlingProfiles.map((p) => (p.teamId === id ? { ...p, teamId: undefined, playerId: undefined } : p))
        n.overPlans = n.overPlans.map((p) => (p.teamId === id ? { ...p, teamId: undefined } : p))
        n.formations = n.formations.map((f) =>
          f.teamId === id ? { ...f, teamId: undefined, fielders: f.fielders.map((x) => ({ ...x, playerId: undefined })) } : f)
        break
      case 'formations':
        n.matchPlans = n.matchPlans.map((m) => ({ ...m, formationIds: m.formationIds.filter((x) => x !== id) }))
        n.scenarios = n.scenarios.map((s) => (s.formationId === id ? { ...s, formationId: undefined } : s))
        n.overPlans = n.overPlans.map((o) => ({ ...o, slots: o.slots.map((s) => (s.formationId === id ? { ...s, formationId: undefined } : s)) }))
        break
      case 'battingPlans':
        n.scenarios = n.scenarios.map((s) => ({ ...s, battingPlanIds: s.battingPlanIds.filter((x) => x !== id) }))
        break
      case 'bowlingProfiles':
        n.scenarios = n.scenarios.map((s) => ({ ...s, bowlingProfileIds: s.bowlingProfileIds.filter((x) => x !== id) }))
        n.overPlans = n.overPlans.map((o) => ({ ...o, slots: o.slots.map((s) => (s.profileId === id ? { ...s, profileId: undefined } : s)) }))
        break
      case 'overPlans':
        n.matchPlans = n.matchPlans.map((m) => (m.overPlanId === id ? { ...m, overPlanId: undefined } : m))
        break
      case 'scenarios':
        n.matchPlans = n.matchPlans.map((m) => ({ ...m, scenarioIds: m.scenarioIds.filter((x) => x !== id) }))
        break
    }
    return n
  })
}

/** Remove a player from a team and from lineups, plans and field markers that use them. */
export function removePlayer(teamId: string, playerId: string) {
  setData((d) => ({
    ...d,
    teams: d.teams.map((t) =>
      t.id !== teamId ? t : {
        ...t,
        players: t.players.filter((p) => p.id !== playerId),
        captainId: t.captainId === playerId ? undefined : t.captainId,
        keeperId: t.keeperId === playerId ? undefined : t.keeperId,
        lineups: t.lineups.map((l) => ({ ...l, xi: l.xi.filter((x) => x !== playerId), reserves: l.reserves.filter((x) => x !== playerId) })),
        updatedAt: Date.now(),
      }),
    matchPlans: d.matchPlans.map((m) => ({ ...m, battingOrder: m.battingOrder.filter((x) => x !== playerId) })),
    battingPlans: d.battingPlans.map((p) => (p.playerId === playerId ? { ...p, playerId: undefined } : p)),
    bowlingProfiles: d.bowlingProfiles.map((p) => (p.playerId === playerId ? { ...p, playerId: undefined } : p)),
    formations: d.formations.map((f) => ({ ...f, fielders: f.fielders.map((x) => (x.playerId === playerId ? { ...x, playerId: undefined } : x)) })),
  }))
}

export function replaceAll(data: AppData) {
  setData(() => data)
  flushSave()
}

export function resetToExamples() {
  const keepPrefs = state.prefs
  setData(() => ({ ...createDefaultData(), prefs: { ...keepPrefs, bookmarks: [] } }))
  flushSave()
}

export function deleteEverything() {
  clearAllStorage()
  setData(() => createEmptyData())
  flushSave()
}
