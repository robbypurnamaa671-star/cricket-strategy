// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'

describe('store', () => {
  it('persists, duplicates and cascades deletes', async () => {
    const s = await import('../store')
    const { STORAGE_KEY } = await import('../storage')
    const d0 = s.getData()
    expect(d0.formations.length).toBeGreaterThan(0)
    const copy = s.duplicate('formations', 'ex-f-t20-pp')!
    expect(s.getItem('formations', copy)!.name).toContain('(copy)')
    s.removeItem('formations', 'ex-f-t20-pp')
    const d = s.getData()
    expect(d.matchPlans[0].formationIds).not.toContain('ex-f-t20-pp')
    expect(d.scenarios.find((x) => x.id === 'ex-s1')!.formationId).toBeUndefined()
    expect(d.overPlans[0].slots.some((x) => x.formationId === 'ex-f-t20-pp')).toBe(false)
    s.removePlayer('ex-team', 'ex-p1')
    expect(s.getData().teams[0].lineups[0].xi).not.toContain('ex-p1')
    expect(s.getData().matchPlans[0].battingOrder).not.toContain('ex-p1')
    s.flushSave()
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.formations.some((f: { id: string }) => f.id === copy)).toBe(true)
    s.deleteEverything()
    expect(s.getData().teams).toEqual([])
  })
})
