import { Archive, ArchiveRestore, ChevronRight, Copy, MoreVertical, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ActionSheet, Badge, Button, Card, Empty, IconButton, Label, Page, Section, Segmented, Select, Sheet, confirmDialog } from '../components/ui'
import { createBattingPlan, createBowlingProfile, createMatchPlan, createOverPlan, createScenario } from '../lib/actions'
import { BATTING_ROLES, BOWLING_ROLES, BOWLING_STYLES, FORMATS, SCENARIO_TYPES, formatShort } from '../lib/cricket'
import { duplicate, patchItem, removeItem, useData } from '../lib/store'
import { toast } from '../lib/toast'
import type { CollectionKey, Format, ScenarioType } from '../lib/types'
import { formatDate, timeAgo } from '../lib/util'

type Tab = 'matches' | 'batting' | 'bowling' | 'scenarios'
const TITLES: Record<Tab, string> = { matches: 'Match plans', batting: 'Batting plans', bowling: 'Bowling plans', scenarios: 'Match scenarios' }

interface MenuTarget {
  key: CollectionKey
  id: string
  title: string
  path: string
  archived?: boolean
}

export default function Plans() {
  const { tab: raw } = useParams()
  const tab = (raw && raw in TITLES ? raw : 'matches') as Tab
  const nav = useNavigate()
  const [menu, setMenu] = useState<MenuTarget | null>(null)
  const [overSheet, setOverSheet] = useState(false)
  const [scenarioSheet, setScenarioSheet] = useState(false)

  const add = () => {
    if (tab === 'matches') nav(`/match/${createMatchPlan()}`)
    if (tab === 'batting') nav(`/batting/${createBattingPlan()}`)
    if (tab === 'bowling') nav(`/bowling/${createBowlingProfile()}`)
    if (tab === 'scenarios') setScenarioSheet(true)
  }

  return (
    <Page title={TITLES[tab]} actions={<Button variant="primary" size="sm" icon={<Plus size={18} />} onClick={add}>New</Button>}>
      <Segmented className="mb-5" value={tab} onChange={(v) => nav(`/plans/${v}`, { replace: true })}
        options={[{ value: 'matches', label: 'Matches' }, { value: 'batting', label: 'Batting' }, { value: 'bowling', label: 'Bowling' }, { value: 'scenarios', label: 'Scenarios' }]} />
      {tab === 'matches' && <Matches onMenu={setMenu} onAdd={add} />}
      {tab === 'batting' && <Batting onMenu={setMenu} onAdd={add} />}
      {tab === 'bowling' && <Bowling onMenu={setMenu} onAdd={add} onAddOvers={() => setOverSheet(true)} />}
      {tab === 'scenarios' && <Scenarios onMenu={setMenu} onAdd={add} />}

      <ActionSheet open={!!menu} onClose={() => setMenu(null)} title={menu?.title} actions={menu ? [
        { label: 'Duplicate', icon: <Copy size={18} />, onClick: () => { const id = duplicate(menu.key, menu.id); toast('Duplicated'); if (id) nav(`${menu.path}/${id}`) } },
        ...(menu.key === 'matchPlans' ? [{
          label: menu.archived ? 'Restore from archive' : 'Archive',
          icon: menu.archived ? <ArchiveRestore size={18} /> : <Archive size={18} />,
          onClick: () => { patchItem('matchPlans', menu.id, { archived: !menu.archived }); toast(menu.archived ? 'Restored' : 'Archived') },
        }] : []),
        {
          label: 'Delete', icon: <Trash2 size={18} />, danger: true, onClick: async () => {
            if (await confirmDialog({ title: `Delete \u201c${menu.title}\u201d?`, text: 'This cannot be undone.', confirm: 'Delete', danger: true })) {
              removeItem(menu.key, menu.id)
              toast('Deleted')
            }
          },
        },
      ] : []} />
      <NewOverPlanSheet open={overSheet} onClose={() => setOverSheet(false)} />
      <NewScenarioSheet open={scenarioSheet} onClose={() => setScenarioSheet(false)} />
    </Page>
  )
}

function Row({ title, meta, badges, onOpen, onMore }: { title: string; meta?: ReactNode; badges?: ReactNode; onOpen: () => void; onMore: () => void }) {
  return (
    <div className="flex items-center gap-1 rounded-2xl border border-line bg-surface">
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 p-4 pr-1 text-left active:opacity-70">
        <p className="truncate font-medium">{title}</p>
        {meta && <p className="mt-0.5 truncate text-xs text-muted">{meta}</p>}
        {badges && <div className="mt-2 flex flex-wrap gap-1">{badges}</div>}
      </button>
      <IconButton label={`Actions for ${title}`} className="mr-1 text-muted" onClick={onMore}><MoreVertical size={18} /></IconButton>
    </div>
  )
}

function Matches({ onMenu, onAdd }: { onMenu: (m: MenuTarget) => void; onAdd: () => void }) {
  const { matchPlans, teams } = useData()
  const nav = useNavigate()
  const [showArchived, setShowArchived] = useState(false)
  const list = matchPlans.filter((m) => m.archived === showArchived).sort((a, b) => b.updatedAt - a.updatedAt)
  const archivedCount = matchPlans.filter((m) => m.archived).length
  return (
    <>
      {list.length === 0 ? (
        showArchived ? <Empty title="Nothing archived" /> :
          <Empty title="No match plans yet" text="A match plan brings together your XI, batting order, bowling plan, fields and scenarios." action={<Button variant="primary" onClick={onAdd}>Create a match plan</Button>} />
      ) : (
        <div className="space-y-2">
          {list.map((m) => {
            const team = teams.find((t) => t.id === m.teamId)
            return (
              <Row key={m.id} title={m.title}
                meta={[team?.name, m.opponent && `vs ${m.opponent}`, m.date ? formatDate(m.date) : `Edited ${timeAgo(m.updatedAt)}`].filter(Boolean).join(' · ')}
                badges={<><Badge tone="accent">{formatShort(m.format)}</Badge><Badge>{m.formationIds.length} fields</Badge><Badge>{m.scenarioIds.length} scenarios</Badge></>}
                onOpen={() => nav(`/match/${m.id}`)}
                onMore={() => onMenu({ key: 'matchPlans', id: m.id, title: m.title, path: '/match', archived: m.archived })} />
            )
          })}
        </div>
      )}
      {(archivedCount > 0 || showArchived) && (
        <Button variant="ghost" className="mt-4 w-full" icon={<Archive size={16} />} onClick={() => setShowArchived(!showArchived)}>
          {showArchived ? 'Back to active plans' : `Archived (${archivedCount})`}
        </Button>
      )}
    </>
  )
}

function Batting({ onMenu, onAdd }: { onMenu: (m: MenuTarget) => void; onAdd: () => void }) {
  const { battingPlans } = useData()
  const nav = useNavigate()
  if (!battingPlans.length) return <Empty title="No batting plans" text="Plan roles, phase approaches and scoring areas for each batter." action={<Button variant="primary" onClick={onAdd}>Create a batting plan</Button>} />
  const sorted = battingPlans.slice().sort((a, b) => a.position - b.position)
  return (
    <div className="space-y-2">
      {sorted.map((p) => (
        <Row key={p.id} title={p.title || p.batterName || 'Batting plan'}
          meta={`${p.batterName || 'No batter set'} · No. ${p.position} · ${p.hand}HB`}
          badges={<><Badge tone="accent">{BATTING_ROLES[p.role].label}</Badge><Badge>{formatShort(p.format)}</Badge></>}
          onOpen={() => nav(`/batting/${p.id}`)}
          onMore={() => onMenu({ key: 'battingPlans', id: p.id, title: p.title || 'Batting plan', path: '/batting' })} />
      ))}
    </div>
  )
}

function Bowling({ onMenu, onAdd, onAddOvers }: { onMenu: (m: MenuTarget) => void; onAdd: () => void; onAddOvers: () => void }) {
  const { bowlingProfiles, overPlans } = useData()
  const nav = useNavigate()
  return (
    <>
      <Section title="Bowling profiles" action={<Button size="sm" variant="ghost" icon={<Plus size={16} />} onClick={onAdd}>Profile</Button>}>
        {bowlingProfiles.length === 0 ? <Empty title="No bowling profiles" text="Record style, role, line and length, variations and phase plans." /> : (
          <div className="space-y-2">
            {bowlingProfiles.map((p) => (
              <Row key={p.id} title={p.bowlerName} meta={BOWLING_STYLES[p.style]}
                badges={<><Badge tone="accent">{BOWLING_ROLES[p.role].label}</Badge>{p.variations.length > 0 && <Badge>{p.variations.length} variations</Badge>}</>}
                onOpen={() => nav(`/bowling/${p.id}`)}
                onMore={() => onMenu({ key: 'bowlingProfiles', id: p.id, title: p.bowlerName, path: '/bowling' })} />
            ))}
          </div>
        )}
      </Section>
      <Section title="Over-by-over plans" action={<Button size="sm" variant="ghost" icon={<Plus size={16} />} onClick={onAddOvers}>Over plan</Button>}>
        {overPlans.length === 0 ? <Empty title="No over plans" text="Assign a bowler, intent and field to every over." action={<Button onClick={onAddOvers}>Create an over plan</Button>} /> : (
          <div className="space-y-2">
            {overPlans.map((o) => {
              const filled = o.slots.filter((s) => s.profileId).length
              return (
                <Row key={o.id} title={o.name} meta={`${o.overs} overs · ${filled} assigned`}
                  badges={<Badge tone="accent">{formatShort(o.format)}</Badge>}
                  onOpen={() => nav(`/overs/${o.id}`)}
                  onMore={() => onMenu({ key: 'overPlans', id: o.id, title: o.name, path: '/overs' })} />
              )
            })}
          </div>
        )}
      </Section>
    </>
  )
}

function Scenarios({ onMenu, onAdd }: { onMenu: (m: MenuTarget) => void; onAdd: () => void }) {
  const { scenarios } = useData()
  const nav = useNavigate()
  const [side, setSide] = useState<'all' | 'batting' | 'bowling'>('all')
  if (!scenarios.length) return <Empty title="No scenarios" text="Prepare for situations like defending a low total or chasing a big target." action={<Button variant="primary" onClick={onAdd}>Create a scenario</Button>} />
  const list = scenarios.filter((s) => side === 'all' || s.side === side)
  return (
    <>
      <Segmented className="mb-3" value={side} onChange={setSide} options={[{ value: 'all', label: 'All' }, { value: 'batting', label: 'Batting' }, { value: 'bowling', label: 'Bowling' }]} />
      <div className="space-y-2">
        {list.map((s) => (
          <Row key={s.id} title={s.title} meta={s.objective || SCENARIO_TYPES[s.type].hint}
            badges={<><Badge tone="accent">{SCENARIO_TYPES[s.type].label}</Badge><Badge>{formatShort(s.format)}</Badge><Badge>{s.side === 'batting' ? 'Batting' : 'Bowling'}</Badge>{s.example && <Badge tone="gold">Example</Badge>}</>}
            onOpen={() => nav(`/scenario/${s.id}`)}
            onMore={() => onMenu({ key: 'scenarios', id: s.id, title: s.title, path: '/scenario' })} />
        ))}
      </div>
    </>
  )
}

function NewOverPlanSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const { prefs } = useData()
  const [format, setFormat] = useState<Format>(prefs.defaultFormat === 'test' ? 't20' : prefs.defaultFormat)
  const [overs, setOvers] = useState(String(FORMATS.find((f) => f.id === format)?.overs ?? 20))
  const create = () => {
    const n = Math.min(90, Math.max(1, parseInt(overs) || 20))
    onClose()
    nav(`/overs/${createOverPlan(format, n)}`)
  }
  return (
    <Sheet open={open} onClose={onClose} title="New over-by-over plan" footer={<Button variant="primary" className="flex-1" onClick={create}>Create</Button>}>
      <Label label="Format">
        <Select value={format} onChange={(v: Format) => { setFormat(v); setOvers(String(FORMATS.find((f) => f.id === v)?.overs ?? 20)) }}
          options={FORMATS.map((f) => ({ value: f.id, label: f.label }))} />
      </Label>
      <Label label="Number of overs" hint="For Tests, plan a session or a spell (e.g. 30 overs).">
        <Select value={overs} onChange={setOvers} options={['5', '6', '8', '10', '12', '15', '20', '25', '30', '35', '40', '45', '50'].map((v) => ({ value: v, label: `${v} overs` }))} />
      </Label>
    </Sheet>
  )
}

function NewScenarioSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const pick = (t: ScenarioType) => {
    onClose()
    nav(`/scenario/${createScenario(t)}`)
  }
  return (
    <Sheet open={open} onClose={onClose} title="What are you preparing for?">
      <div className="space-y-2">
        {(Object.keys(SCENARIO_TYPES) as ScenarioType[]).map((k) => (
          <Card key={k} onClick={() => pick(k)} className="flex items-center gap-3 !p-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{SCENARIO_TYPES[k].label}</p>
              <p className="text-xs text-muted">{SCENARIO_TYPES[k].hint}</p>
            </div>
            <ChevronRight size={16} className="text-muted" />
          </Card>
        ))}
      </div>
    </Sheet>
  )
}
