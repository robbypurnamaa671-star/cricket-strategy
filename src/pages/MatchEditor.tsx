import { Archive, ArchiveRestore, ArrowDown, ArrowUp, ChevronRight, Plus, RefreshCw, Share2, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { EditorMenu, Saved } from '../components/editor'
import { FormationThumb } from '../components/FormationCard'
import { Badge, Button, Card, Empty, IconButton, Input, Label, Page, Section, Select, Sheet, TextArea } from '../components/ui'
import { createScenario } from '../lib/actions'
import { BOWLING_STYLES, CATEGORIES, FORMATS, PLAYER_ROLES, SCENARIO_TYPES, formatLabel } from '../lib/cricket'
import { checkOverPlan } from '../lib/overs'
import { shareText } from '../lib/share'
import { patchItem, useData } from '../lib/store'
import { toast } from '../lib/toast'
import type { AppData, Format, MatchPlan } from '../lib/types'
import { formatDate, move } from '../lib/util'
import { TeamBadge } from './Teams'

export function matchSummary(m: MatchPlan, d: AppData): string {
  const team = d.teams.find((t) => t.id === m.teamId)
  const byId = new Map(team?.players.map((p) => [p.id, p]) ?? [])
  const lines: string[] = [`${m.title}`, `${team ? team.name + ' ' : ''}vs ${m.opponent || 'TBC'} · ${formatLabel(m.format)}${m.date ? ' · ' + formatDate(m.date) : ''}${m.venue ? ' · ' + m.venue : ''}`, '']
  if (m.battingOrder.length) {
    lines.push('BATTING ORDER')
    m.battingOrder.forEach((id, i) => {
      const p = byId.get(id)
      if (p) lines.push(`${i + 1}. ${p.name}${team?.captainId === id ? ' (c)' : ''}${team?.keeperId === id ? ' (wk)' : ''}`)
    })
    lines.push('')
  }
  const op = d.overPlans.find((o) => o.id === m.overPlanId)
  if (op || m.bowlingNotes) {
    lines.push('BOWLING')
    if (op) {
      lines.push(op.name)
      const names = new Map(d.bowlingProfiles.map((b) => [b.id, b.bowlerName]))
      op.slots.filter((s) => s.profileId).sort((a, b) => a.over - b.over).forEach((s) => lines.push(`Over ${s.over}: ${names.get(s.profileId!) ?? '?'}${s.intent ? ' – ' + s.intent : ''}`))
    }
    if (m.bowlingNotes) lines.push(m.bowlingNotes)
    lines.push('')
  }
  const fs = m.formationIds.map((id) => d.formations.find((f) => f.id === id)).filter(Boolean)
  if (fs.length) {
    lines.push('FIELDS')
    fs.forEach((f) => lines.push(`• ${f!.name}: ${f!.fielders.filter((x) => x.kind === 'fielder').map((x) => x.label).join(', ')}`))
    lines.push('')
  }
  const sc = m.scenarioIds.map((id) => d.scenarios.find((s) => s.id === id)).filter(Boolean)
  if (sc.length) {
    lines.push('SCENARIOS')
    sc.forEach((s) => lines.push(`• ${s!.title}: ${s!.objective || s!.strategy}`))
    lines.push('')
  }
  for (const [label, v] of [['OPPOSITION', m.opponentNotes], ['CONDITIONS', m.conditions], ['TACTICAL NOTES', m.tacticalNotes]] as const)
    if (v) lines.push(label, v, '')
  lines.push('Prepared with Cricket Strategy')
  return lines.join('\n')
}

export default function MatchEditor() {
  const { id } = useParams()
  const nav = useNavigate()
  const d = useData()
  const m = d.matchPlans.find((x) => x.id === id)
  const [picker, setPicker] = useState<'fields' | 'scenarios' | null>(null)
  if (!m) return <Page title="Match plan" back="/plans/matches"><Empty title="This match plan no longer exists" /></Page>

  const set = (patch: Partial<MatchPlan>) => patchItem('matchPlans', m.id, patch)
  const team = d.teams.find((t) => t.id === m.teamId)
  const lineup = team?.lineups.find((l) => l.id === m.lineupId)
  const byId = new Map(team?.players.map((p) => [p.id, p]) ?? [])
  const order = m.battingOrder.filter((pid) => byId.has(pid))
  const overPlan = d.overPlans.find((o) => o.id === m.overPlanId)
  const fields = m.formationIds.map((fid) => d.formations.find((f) => f.id === fid)).filter((f) => !!f)
  const scen = m.scenarioIds.map((sid) => d.scenarios.find((s) => s.id === sid)).filter((s) => !!s)

  const chooseTeam = (tid: string) => {
    const t = d.teams.find((x) => x.id === tid)
    const l = t?.lineups.find((x) => x.id === t.activeLineupId) ?? t?.lineups[0]
    set({ teamId: t?.id, lineupId: l?.id, battingOrder: l?.xi.slice() ?? [] })
  }
  const chooseLineup = (lid: string) => {
    const l = team?.lineups.find((x) => x.id === lid)
    set({ lineupId: l?.id, battingOrder: l?.xi.slice() ?? [] })
  }
  const share = async () => {
    const r = await shareText(m.title, matchSummary(m, d))
    if (r === 'copied') toast('Summary copied to clipboard')
    if (r === 'failed') toast('Could not share the summary', 'error')
  }

  return (
    <Page title={m.title || 'Match plan'} subtitle={m.archived ? 'Archived' : <Saved />} back="/plans/matches"
      actions={<>
        <IconButton label="Share summary" onClick={share}><Share2 size={20} /></IconButton>
        <EditorMenu collection="matchPlans" id={m.id} title={m.title} path="/match" backTo="/plans/matches" extra={[
          { label: m.archived ? 'Restore from archive' : 'Archive', icon: m.archived ? <ArchiveRestore size={18} /> : <Archive size={18} />, onClick: () => { set({ archived: !m.archived }); toast(m.archived ? 'Restored' : 'Archived') } },
          { label: 'Share text summary', icon: <Share2 size={18} />, onClick: share },
        ]} />
      </>}>
      <Section title="Match">
        <Label label="Match title"><Input value={m.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} /></Label>
        <Label label="Opponent"><Input value={m.opponent} maxLength={40} placeholder="Opposition team" onChange={(e) => set({ opponent: e.target.value })} /></Label>
        <div className="grid grid-cols-2 gap-3">
          <Label label="Format">
            <Select value={m.format} onChange={(v: Format) => set({ format: v })} options={FORMATS.map((f) => ({ value: f.id, label: f.label }))} />
          </Label>
          <Label label="Date"><Input type="date" value={m.date} onChange={(e) => set({ date: e.target.value })} /></Label>
        </div>
        <Label label="Venue"><Input value={m.venue} maxLength={60} onChange={(e) => set({ venue: e.target.value })} /></Label>
      </Section>

      <Section title="Team selection">
        {d.teams.length === 0 ? (
          <Empty title="No teams yet" action={<Button onClick={() => nav('/teams')}>Create a team</Button>} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Label label="Team">
                <Select value={m.teamId ?? ''} onChange={chooseTeam} options={[{ value: '', label: 'Choose…' }, ...d.teams.map((t) => ({ value: t.id, label: t.name }))]} />
              </Label>
              <Label label="Lineup">
                <Select value={m.lineupId ?? ''} onChange={chooseLineup} options={[{ value: '', label: team ? 'Choose…' : '—' }, ...(team?.lineups ?? []).map((l) => ({ value: l.id, label: l.name }))]} />
              </Label>
            </div>
            {team && (
              <Card className="!p-3">
                <div className="mb-2 flex items-center gap-2">
                  <TeamBadge team={team} size={32} />
                  <p className="flex-1 text-sm font-semibold">Batting order ({order.length})</p>
                  {lineup && <Button size="sm" variant="ghost" icon={<RefreshCw size={14} />} onClick={() => { set({ battingOrder: lineup.xi.slice() }); toast('Order reloaded from lineup') }}>Reload</Button>}
                </div>
                {order.length === 0 ? (
                  <p className="py-3 text-center text-sm text-muted">Pick a lineup, or set one up in <Link className="text-accent underline" to={`/teams/${team.id}?tab=xi`}>Teams</Link>.</p>
                ) : (
                  <ol className="space-y-1">
                    {order.map((pid, i) => {
                      const p = byId.get(pid)!
                      return (
                        <li key={pid} className="flex items-center gap-2 rounded-lg bg-surface-2 py-1 pl-2.5 pr-1">
                          <span className="w-5 text-right text-sm font-bold tabular-nums text-muted">{i + 1}</span>
                          <span className="min-w-0 flex-1 truncate text-sm">
                            {p.name}{team.captainId === pid && <Badge tone="gold" className="ml-1 !h-5">C</Badge>}{team.keeperId === pid && <Badge tone="accent" className="ml-1 !h-5">WK</Badge>}
                            <span className="ml-1 text-xs text-muted">{PLAYER_ROLES[p.role]}</span>
                          </span>
                          <IconButton label={`Move ${p.name} up`} className="!h-8 !w-8" disabled={i === 0} onClick={() => set({ battingOrder: move(order, i, i - 1) })}><ArrowUp size={16} /></IconButton>
                          <IconButton label={`Move ${p.name} down`} className="!h-8 !w-8" disabled={i === order.length - 1} onClick={() => set({ battingOrder: move(order, i, i + 1) })}><ArrowDown size={16} /></IconButton>
                        </li>
                      )
                    })}
                  </ol>
                )}
                <p className="mt-2 text-xs text-muted">Changes here apply to this match only; the saved lineup is untouched.</p>
              </Card>
            )}
          </>
        )}
      </Section>

      <Section title="Bowling plan">
        <Label label="Over-by-over plan">
          <Select value={m.overPlanId ?? ''} onChange={(v) => set({ overPlanId: v || undefined })}
            options={[{ value: '', label: 'None' }, ...d.overPlans.map((o) => ({ value: o.id, label: `${o.name} (${o.overs} ov)` }))]} />
        </Label>
        {overPlan && (() => {
          const names = new Map(d.bowlingProfiles.map((b) => [b.id, b.bowlerName]))
          const check = checkOverPlan(overPlan, names)
          return (
            <Card onClick={() => nav(`/overs/${overPlan.id}`)} className="mb-4 !p-3">
              <div className="flex flex-wrap gap-1.5">
                {[...check.counts.entries()].map(([pid, n]) => {
                  const b = d.bowlingProfiles.find((x) => x.id === pid)
                  return <Badge key={pid} tone="accent">{b?.bowlerName ?? '?'} · {n} ov{b ? ` · ${BOWLING_STYLES[b.style]}` : ''}</Badge>
                })}
              </div>
              {check.issues.length > 0 && <p className="mt-2 text-xs text-warn">{check.issues[0]}</p>}
              <p className="mt-2 flex items-center gap-1 text-xs text-accent">Open over-by-over plan <ChevronRight size={14} /></p>
            </Card>
          )
        })()}
        <Label label="Bowling notes"><TextArea value={m.bowlingNotes} maxLength={1000} onChange={(e) => set({ bowlingNotes: e.target.value })} placeholder="New-ball pair, who bowls at the death, plans per batter" /></Label>
      </Section>

      <Section title={`Fielding strategies (${fields.length})`} action={<Button size="sm" variant="ghost" icon={<Plus size={16} />} onClick={() => setPicker('fields')}>Add</Button>}>
        {fields.length === 0 ? <p className="text-sm text-muted">Attach the fields you plan to use.</p> : (
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
            {fields.map((f) => (
              <div key={f.id} className="relative w-36 shrink-0">
                <button type="button" className="block w-full text-left" onClick={() => nav(`/board/${f.id}`)}>
                  <FormationThumb f={f} />
                  <p className="mt-1 line-clamp-2 text-xs font-medium leading-tight">{f.name}</p>
                  <p className="text-[11px] text-muted">{CATEGORIES[f.category]?.label}</p>
                </button>
                <button type="button" aria-label={`Remove ${f.name}`} onClick={() => set({ formationIds: m.formationIds.filter((x) => x !== f.id) })}
                  className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white"><X size={14} /></button>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title={`Match scenarios (${scen.length})`} action={<Button size="sm" variant="ghost" icon={<Plus size={16} />} onClick={() => setPicker('scenarios')}>Add</Button>}>
        {scen.length === 0 ? <p className="text-sm text-muted">Attach situations you want to be ready for.</p> : (
          <div className="space-y-2">
            {scen.map((s) => (
              <div key={s.id} className="flex items-center gap-1 rounded-2xl border border-line bg-surface">
                <button type="button" className="min-w-0 flex-1 p-3 text-left" onClick={() => nav(`/scenario/${s.id}`)}>
                  <p className="truncate text-sm font-medium">{s.title}</p>
                  <p className="truncate text-xs text-muted">{SCENARIO_TYPES[s.type].label} · {s.side}</p>
                </button>
                <IconButton label={`Remove ${s.title}`} className="text-muted" onClick={() => set({ scenarioIds: m.scenarioIds.filter((x) => x !== s.id) })}><X size={18} /></IconButton>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Tactical notes">
        <Label label="Opposition"><TextArea value={m.opponentNotes} maxLength={1500} onChange={(e) => set({ opponentNotes: e.target.value })} placeholder="Key batters and bowlers, weaknesses, matchups" /></Label>
        <Label label="Pitch and conditions"><TextArea value={m.conditions} maxLength={1000} onChange={(e) => set({ conditions: e.target.value })} placeholder="Pitch, weather, boundary sizes, toss decision" /></Label>
        <Label label="Game plan"><TextArea rows={4} value={m.tacticalNotes} maxLength={2000} onChange={(e) => set({ tacticalNotes: e.target.value })} /></Label>
      </Section>

      <Button className="w-full" icon={<Share2 size={18} />} onClick={share}>Share match plan as text</Button>

      <Sheet open={picker === 'fields'} onClose={() => setPicker(null)} title="Attach fielding strategies"
        footer={<><Button onClick={() => nav('/board?new=1')}>New formation</Button><Button variant="primary" className="flex-1" onClick={() => setPicker(null)}>Done</Button></>}>
        <div className="grid grid-cols-3 gap-2">
          {d.formations.map((f) => {
            const on = m.formationIds.includes(f.id)
            return (
              <button key={f.id} type="button" aria-pressed={on} onClick={() => set({ formationIds: on ? m.formationIds.filter((x) => x !== f.id) : [...m.formationIds, f.id] })}
                className={`rounded-xl border-2 p-1 text-left ${on ? 'border-accent' : 'border-transparent'}`}>
                <FormationThumb f={f} />
                <p className="mt-1 line-clamp-2 text-[11px] font-medium leading-tight">{f.name}</p>
              </button>
            )
          })}
        </div>
      </Sheet>
      <Sheet open={picker === 'scenarios'} onClose={() => setPicker(null)} title="Attach scenarios"
        footer={<><Button onClick={() => { const sid = createScenario(); set({ scenarioIds: [...m.scenarioIds, sid] }); nav(`/scenario/${sid}`) }}>New scenario</Button><Button variant="primary" className="flex-1" onClick={() => setPicker(null)}>Done</Button></>}>
        <div className="space-y-2">
          {d.scenarios.map((s) => {
            const on = m.scenarioIds.includes(s.id)
            return (
              <button key={s.id} type="button" aria-pressed={on} onClick={() => set({ scenarioIds: on ? m.scenarioIds.filter((x) => x !== s.id) : [...m.scenarioIds, s.id] })}
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${on ? 'border-accent bg-accent-soft/50' : 'border-line'}`}>
                <span className={`h-5 w-5 shrink-0 rounded-md border-2 ${on ? 'border-accent bg-accent' : 'border-line'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{s.title}</span>
                  <span className="block truncate text-xs text-muted">{SCENARIO_TYPES[s.type].label}</span>
                </span>
              </button>
            )
          })}
        </div>
      </Sheet>
    </Page>
  )
}
