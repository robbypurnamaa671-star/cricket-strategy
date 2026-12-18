import { describe, expect, it } from 'vitest'
import { PRESET_FORMATIONS } from '../defaults'
import { DEFAULT_RULES, POSITIONS, checkField, constrain, defaultField, describePoint, isOutsideRing, mirrorFielders, phasesFor, positionXY, CENTER, MAX_R } from '../field'

describe('field geometry', () => {
  it('keeps every named position inside the rope', () => {
    for (const p of POSITIONS) expect(Math.hypot(p.x - CENTER, p.y - CENTER)).toBeLessThanOrEqual(MAX_R + 1e-9)
  })
  it('classifies ring and deep positions consistently', () => {
    for (const p of POSITIONS) {
      if (p.key === 'bowler' || p.key === 'wk') continue
      expect(isOutsideRing(p.x, p.y), p.key).toBe(p.depth === 'deep')
    }
  })
  it('names a point by its nearest position, mirrored for left-handers', () => {
    const cover = POSITIONS.find((p) => p.key === 'cover')!
    expect(describePoint(cover.x, cover.y, 'R').name).toBe('Cover')
    const l = positionXY(cover, 'L')
    expect(describePoint(l.x, l.y, 'L').name).toBe('Cover')
    expect(describePoint(l.x, l.y, 'R').name).not.toBe('Cover')
  })
  it('clamps markers inside the rope and off the pitch, and separates overlaps', () => {
    const out = constrain(1, 0.5, [])
    expect(Math.hypot(out.x - CENTER, out.y - CENTER)).toBeLessThanOrEqual(MAX_R + 1e-3)
    const pitch = constrain(0.5, 0.5, [])
    expect(Math.abs(pitch.x - 0.5)).toBeGreaterThan(0.018)
    const sep = constrain(0.3, 0.3, [{ x: 0.3, y: 0.3 }])
    expect(Math.hypot(sep.x - 0.3, sep.y - 0.3)).toBeGreaterThanOrEqual(0.033)
  })
  it('mirrors back to the original', () => {
    const f = defaultField('R')
    expect(mirrorFielders(mirrorFielders(f)).map((x) => x.x)).toEqual(f.map((x) => x.x))
  })
})

describe('restriction checks', () => {
  it('default field is legal everywhere', () => {
    const c = checkField(defaultField('R'), 'R', 't20', 2, DEFAULT_RULES)
    expect(c.issues).toEqual([])
    expect(c.outside).toBe(2)
  })
  it('every example formation fits its own format restrictions', () => {
    for (const f of PRESET_FORMATIONS) {
      const phases = phasesFor(f.format, DEFAULT_RULES)
      const max = Math.max(...phases.map((p) => p.maxOutside ?? 99))
      const c = checkField(f.fielders, f.hand, f.format, max === 99 ? null : max, DEFAULT_RULES)
      expect(c.issues, f.name).toEqual([])
      expect(f.fielders).toHaveLength(11)
    }
  })
  it('the T20 powerplay example respects the 2-out limit', () => {
    const f = PRESET_FORMATIONS.find((x) => x.id === 'ex-f-t20-pp')!
    expect(checkField(f.fielders, 'R', 't20', 2, DEFAULT_RULES).outside).toBeLessThanOrEqual(2)
  })
  it('flags three fielders behind square on the leg side', () => {
    const keys = ['legslip', 'leggully', 'fineleg']
    const field = defaultField('R').filter((f) => f.kind !== 'fielder').concat(keys.map((k) => {
      const p = POSITIONS.find((x) => x.key === k)!
      return { id: k, label: p.name, autoLabel: true, x: p.x, y: p.y, kind: 'fielder' as const }
    }))
    const c = checkField(field, 'R', 'test', null, DEFAULT_RULES)
    expect(c.behindSquareLeg).toBe(3)
    expect(c.issues.some((i) => i.includes('Law 28.4'))).toBe(true)
  })
  it('flags too many fielders outside the circle', () => {
    const f = PRESET_FORMATIONS.find((x) => x.id === 'ex-f-defensive')!
    const c = checkField(f.fielders, 'R', 't20', 2, DEFAULT_RULES)
    expect(c.issues.some((i) => i.includes('outside the inner circle'))).toBe(true)
  })
})
