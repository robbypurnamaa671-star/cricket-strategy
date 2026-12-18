import type { Format, OverPlan, RuleSet } from './types'

/** Usual maximum overs per bowler. Club competitions vary; this is the common one-fifth rule. */
export function bowlerQuota(format: Format, overs: number): number | null {
  if (format === 'test') return null
  return Math.ceil(overs / 5)
}

export function phaseOf(format: Format, over: number, total: number, rules: RuleSet): string {
  if (format === 'test') return ''
  const list = rules[format]
  const i = list.findIndex((p) => over >= p.from && over <= p.to)
  if (i === -1) return over > total - 4 ? 'Death' : 'Middle'
  if (i === 0) return 'Powerplay'
  if (i === list.length - 1 && list.length > 1) return format === 't20' || format === 'local' ? (over > total - 5 ? 'Death' : 'Middle') : 'Death'
  return 'Middle'
}

export interface OverCheck {
  counts: Map<string, number>
  issues: string[]
  consecutive: Set<number>
}

export function checkOverPlan(o: OverPlan, names: Map<string, string>): OverCheck {
  const counts = new Map<string, number>()
  const consecutive = new Set<number>()
  const slots = o.slots.slice().sort((a, b) => a.over - b.over)
  slots.forEach((s, i) => {
    if (!s.profileId) return
    counts.set(s.profileId, (counts.get(s.profileId) ?? 0) + 1)
    const prev = slots[i - 1]
    if (prev && prev.profileId === s.profileId && prev.over === s.over - 1) consecutive.add(s.over)
  })
  const issues: string[] = []
  const quota = bowlerQuota(o.format, o.overs)
  if (quota !== null)
    counts.forEach((n, id) => {
      if (n > quota) issues.push(`${names.get(id) ?? 'A bowler'} has ${n} overs; the usual limit is ${quota}.`)
    })
  if (consecutive.size) issues.push(`Consecutive overs by the same bowler: over ${[...consecutive].join(', ')}. A bowler cannot bowl two overs in a row.`)
  return { counts, issues, consecutive }
}
