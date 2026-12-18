import { describe, expect, it } from 'vitest'
import { createDefaultData } from '../defaults'
import { exportPayload, parseImport, sanitize } from '../storage'
import { checkOverPlan } from '../overs'

describe('storage', () => {
  it('round-trips an export', () => {
    const d = createDefaultData()
    const back = parseImport(exportPayload(d))
    expect(back.teams[0].players).toHaveLength(14)
    expect(back.formations.map((f) => f.fielders.map((x) => [x.x, x.y]))).toEqual(d.formations.map((f) => f.fielders.map((x) => [x.x, x.y])))
    expect(back.matchPlans[0].battingOrder).toEqual(d.matchPlans[0].battingOrder)
  })
  it('rejects files that are not app data', () => {
    expect(() => parseImport('not json')).toThrow()
    expect(() => parseImport('{"hello":1}')).toThrow()
    expect(() => parseImport('[1,2]')).toThrow()
  })
  it('repairs damaged records instead of failing', () => {
    const d = sanitize({
      teams: [{ name: 5, players: [{ name: 'A' }, null], lineups: [{ xi: ['ghost'] }] }, 'junk'],
      formations: [{ id: 'f', fielders: [{ x: 9, y: -3 }, 'x'] }, { id: 'f' }],
      matchPlans: [{ title: 'M' }],
    })
    expect(d.teams).toHaveLength(1)
    expect(d.teams[0].name).toBe('Team')
    expect(d.teams[0].players).toHaveLength(1)
    expect(d.teams[0].lineups[0].xi).toEqual([])
    expect(d.formations).toHaveLength(1)
    expect(d.formations[0].fielders[0]).toMatchObject({ x: 1, y: 0, kind: 'fielder' })
    expect(d.matchPlans[0].formationIds).toEqual([])
    expect(d.rules.t20[0].maxOutside).toBe(2)
  })
  it('sample over plan has no consecutive overs or quota breaches', () => {
    const d = createDefaultData()
    const c = checkOverPlan(d.overPlans[0], new Map())
    expect(c.issues).toEqual([])
    expect([...c.counts.values()].every((n) => n === 4)).toBe(true)
  })
  it('detects consecutive overs', () => {
    const d = createDefaultData()
    const o = structuredClone(d.overPlans[0])
    o.slots[1].profileId = o.slots[0].profileId
    expect(checkOverPlan(o, new Map()).consecutive.has(2)).toBe(true)
  })
})
