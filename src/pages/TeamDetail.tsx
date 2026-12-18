import { AlertTriangle, ArrowDown, ArrowUp, Copy, ImagePlus, MoreVertical, Pencil, Plus, Trash2, UserMinus, UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import {
  ActionSheet, Badge, Button, Card, Empty, IconButton, Input, Label, Page, Section, Segmented, Select, Sheet, TextArea, Toggle, confirmDialog,
} from '../components/ui'
import { BOWLING_STYLES, PLAYER_ROLES, TEAM_COLORS } from '../lib/cricket'
import { removeItem, removePlayer, upsert, useData } from '../lib/store'
import { toast } from '../lib/toast'
import type { BowlingStyle, Hand, Lineup, Player, PlayerRole, Team } from '../lib/types'
import { cx, move, resizeImage, uid } from '../lib/util'
import { PlayerAvatar, TeamBadge } from './Teams'

type Tab = 'squad' | 'xi' | 'details'

export default function TeamDetail() {
  const { id } = useParams()
  const { teams } = useData()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'squad'
  const team = teams.find((t) => t.id === id)
  const [editing, setEditing] = useState<Player | null>(null)

  if (!team) return <Page title="Team" back="/teams"><Empty title="Team not found" /></Page>

  const save = (patch: Partial<Team>) => upsert('teams', { ...team, ...patch })
  const newPlayer = (): Player => ({ id: uid(), name: '', jersey: '', role: 'batter', bat: 'R', bowl: 'none', notes: '' })

  return (
    <Page title={team.name} subtitle={`${team.players.length} players`} back="/teams"
      actions={tab === 'squad' ? <Button size="sm" variant="primary" icon={<Plus size={18} />} onClick={() => setEditing(newPlayer())}>Player</Button> : undefined}>
      <div className="mb-4 flex items-center gap-3">
        <TeamBadge team={team} size={52} />
        <Segmented className="flex-1" value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })}
          options={[{ value: 'squad', label: 'Squad' }, { value: 'xi', label: 'Playing XI' }, { value: 'details', label: 'Team' }]} />
      </div>
      {tab === 'squad' && <Squad team={team} onEdit={setEditing} onAdd={() => setEditing(newPlayer())} />}
      {tab === 'xi' && <LineupEditor team={team} save={save} />}
      {tab === 'details' && <TeamDetails team={team} save={save} onDelete={async () => {
        if (await confirmDialog({ title: `Delete ${team.name}?`, text: 'Players and lineups are deleted. Plans that referenced this team keep their text.', confirm: 'Delete team', danger: true })) {
          removeItem('teams', team.id)
          nav('/teams', { replace: true })
          toast('Team deleted')
        }
      }} />}
      {editing && <PlayerSheet team={team} player={editing} onClose={() => setEditing(null)} />}
    </Page>
  )
}

function Squad({ team, onEdit, onAdd }: { team: Team; onEdit: (p: Player) => void; onAdd: () => void }) {
  const [filter, setFilter] = useState<'all' | PlayerRole>('all')
  if (!team.players.length)
    return <Empty title="No players yet" text="Add players with their role, batting hand and bowling style." action={<Button variant="primary" onClick={onAdd}>Add first player</Button>} />
  const list = team.players.filter((p) => filter === 'all' || p.role === filter || (filter === 'wicketkeeper' && p.role === 'keeper-batter'))
  return (
    <>
      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
        {(['all', 'batter', 'bowler', 'all-rounder', 'wicketkeeper'] as const).map((r) => (
          <button key={r} type="button" onClick={() => setFilter(r)}
            className={cx('h-8 shrink-0 rounded-full border px-3 text-sm', filter === r ? 'border-accent bg-accent-soft' : 'border-line text-muted')}>
            {r === 'all' ? 'All' : PLAYER_ROLES[r] + 's'}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {list.map((p) => (
          <Card key={p.id} onClick={() => onEdit(p)} className="flex items-center gap-3 !py-3">
            <PlayerAvatar name={p.name} jersey={p.jersey} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate font-medium">
                {p.name || 'Unnamed'}
                {team.captainId === p.id && <Badge tone="gold">C</Badge>}
                {team.keeperId === p.id && <Badge tone="accent">WK</Badge>}
              </p>
              <p className="truncate text-xs text-muted">
                {PLAYER_ROLES[p.role]} · {p.bat === 'R' ? 'RHB' : 'LHB'}{p.bowl !== 'none' ? ` · ${BOWLING_STYLES[p.bowl]}` : ''}
              </p>
            </div>
            <Pencil size={16} className="text-muted" />
          </Card>
        ))}
      </div>
    </>
  )
}

function PlayerSheet({ team, player, onClose }: { team: Team; player: Player; onClose: () => void }) {
  const isNew = !team.players.some((p) => p.id === player.id)
  const [p, setP] = useState(player)
  const [captain, setCaptain] = useState(team.captainId === player.id)
  const [keeper, setKeeper] = useState(team.keeperId === player.id)
  const set = (patch: Partial<Player>) => setP((x) => ({ ...x, ...patch }))
  const save = () => {
    if (!p.name.trim()) return toast('Enter the player\u2019s name', 'error')
    const clean = { ...p, name: p.name.trim(), jersey: p.jersey.trim() }
    const players = isNew ? [...team.players, clean] : team.players.map((x) => (x.id === p.id ? clean : x))
    const captainId = captain ? p.id : team.captainId === p.id ? undefined : team.captainId
    const keeperId = keeper ? p.id : team.keeperId === p.id ? undefined : team.keeperId
    upsert('teams', { ...team, players, captainId, keeperId })
    toast(isNew ? 'Player added' : 'Player saved')
    onClose()
  }
  const del = async () => {
    if (await confirmDialog({ title: `Remove ${p.name || 'player'}?`, text: 'They are removed from every lineup and from field markers.', confirm: 'Remove', danger: true })) {
      removePlayer(team.id, p.id)
      onClose()
    }
  }
  return (
    <Sheet open onClose={onClose} title={isNew ? 'New player' : 'Edit player'}
      footer={<>{!isNew && <Button variant="danger" icon={<Trash2 size={16} />} onClick={del}>Remove</Button>}<Button variant="primary" className="flex-1" onClick={save}>Save</Button></>}>
      <div className="grid grid-cols-[1fr_88px] gap-3">
        <Label label="Name"><Input value={p.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} placeholder="Player name" /></Label>
        <Label label="Jersey"><Input value={p.jersey} maxLength={3} inputMode="numeric" onChange={(e) => set({ jersey: e.target.value.replace(/[^0-9]/g, '') })} placeholder="#" /></Label>
      </div>
      <Label label="Playing role">
        <Select value={p.role} onChange={(v: PlayerRole) => set({ role: v })} options={(Object.keys(PLAYER_ROLES) as PlayerRole[]).map((k) => ({ value: k, label: PLAYER_ROLES[k] }))} />
      </Label>
      <Label group label="Batting style">
        <Segmented value={p.bat} onChange={(v: Hand) => set({ bat: v })} options={[{ value: 'R', label: 'Right-hand bat' }, { value: 'L', label: 'Left-hand bat' }]} />
      </Label>
      <Label label="Bowling style">
        <Select value={p.bowl} onChange={(v: BowlingStyle) => set({ bowl: v })} options={(Object.keys(BOWLING_STYLES) as BowlingStyle[]).map((k) => ({ value: k, label: BOWLING_STYLES[k] }))} />
      </Label>
      <Label label="Notes (optional)">
        <TextArea value={p.notes} maxLength={500} onChange={(e) => set({ notes: e.target.value })} placeholder="Strengths, fitness, preferred fielding position…" />
      </Label>
      <Toggle checked={captain} onChange={setCaptain} label="Captain" />
      <Toggle checked={keeper} onChange={setKeeper} label="Wicketkeeper" />
    </Sheet>
  )
}

function LineupEditor({ team, save }: { team: Team; save: (patch: Partial<Team>) => void }) {
  const lineup = team.lineups.find((l) => l.id === team.activeLineupId) ?? team.lineups[0]
  const [menu, setMenu] = useState(false)
  const [renaming, setRenaming] = useState<string | null>(null)
  const byId = new Map(team.players.map((p) => [p.id, p]))

  const setLineup = (l: Lineup) => save({ lineups: team.lineups.map((x) => (x.id === l.id ? l : x)) })
  const addLineup = (from?: Lineup) => {
    const l: Lineup = from ? { ...structuredClone(from), id: uid(), name: `${from.name} (copy)` } : { id: uid(), name: `Lineup ${team.lineups.length + 1}`, xi: [], reserves: [] }
    save({ lineups: [...team.lineups, l], activeLineupId: l.id })
    toast(from ? 'Lineup duplicated' : 'Lineup created')
  }

  if (!team.players.length) return <Empty title="Add players first" text="The playing XI is chosen from the squad." />
  if (!lineup)
    return <Empty title="No lineups" action={<Button variant="primary" onClick={() => addLineup()}>Create a lineup</Button>} />

  const others = team.players.filter((p) => !lineup.xi.includes(p.id) && !lineup.reserves.includes(p.id))
  const xiPlayers = lineup.xi.map((id) => byId.get(id)).filter(Boolean) as Player[]
  const warnings: string[] = []
  if (lineup.xi.length !== 11) warnings.push(`${lineup.xi.length} of 11 selected.`)
  if (!xiPlayers.some((p) => p.id === team.keeperId || p.role === 'wicketkeeper' || p.role === 'keeper-batter')) warnings.push('No wicketkeeper in the XI.')
  if (team.captainId && !lineup.xi.includes(team.captainId)) warnings.push('The captain is not in this XI.')
  const bowlers = xiPlayers.filter((p) => p.bowl !== 'none').length
  if (lineup.xi.length >= 8 && bowlers < 5) warnings.push(`Only ${bowlers} bowling options; limited-overs sides usually need at least five.`)

  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        <Select className="flex-1" value={lineup.id} onChange={(v) => save({ activeLineupId: v })} options={team.lineups.map((l) => ({ value: l.id, label: l.name }))} />
        <IconButton label="Lineup actions" onClick={() => setMenu(true)}><MoreVertical size={20} /></IconButton>
      </div>

      {warnings.length > 0 && (
        <Card className="mb-4 !border-warn/40 !bg-warn/10 !p-3">
          {warnings.map((w) => <p key={w} className="flex gap-2 text-sm text-warn"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{w}</p>)}
        </Card>
      )}

      <Section title={`Playing XI · batting order (${lineup.xi.length}/11)`}>
        {xiPlayers.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">Add players from the squad below.</p>
        ) : (
          <ol className="space-y-1.5">
            {xiPlayers.map((p, i) => (
              <li key={p.id} className="flex items-center gap-2 rounded-xl border border-line bg-surface py-1.5 pl-3 pr-1">
                <span className="w-5 text-right text-sm font-bold tabular-nums text-muted">{i + 1}</span>
                <PlayerAvatar name={p.name} jersey={p.jersey} className="!h-8 !w-8 text-xs" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 truncate text-sm font-medium">
                    {p.name}
                    {team.captainId === p.id && <Badge tone="gold" className="!h-5">C</Badge>}
                    {team.keeperId === p.id && <Badge tone="accent" className="!h-5">WK</Badge>}
                  </p>
                  <p className="truncate text-[11px] text-muted">{PLAYER_ROLES[p.role]} · {p.bat}HB{p.bowl !== 'none' ? ' · ' + BOWLING_STYLES[p.bowl] : ''}</p>
                </div>
                <IconButton label={`Move ${p.name} up`} className="!h-9 !w-9" disabled={i === 0} onClick={() => setLineup({ ...lineup, xi: move(lineup.xi, i, i - 1) })}><ArrowUp size={18} /></IconButton>
                <IconButton label={`Move ${p.name} down`} className="!h-9 !w-9" disabled={i === xiPlayers.length - 1} onClick={() => setLineup({ ...lineup, xi: move(lineup.xi, i, i + 1) })}><ArrowDown size={18} /></IconButton>
                <IconButton label={`Drop ${p.name} from XI`} className="!h-9 !w-9 text-muted" onClick={() => setLineup({ ...lineup, xi: lineup.xi.filter((x) => x !== p.id), reserves: [...lineup.reserves, p.id] })}><UserMinus size={18} /></IconButton>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <Section title={`Substitutes & reserves (${lineup.reserves.length})`}>
        {lineup.reserves.length === 0 ? <p className="text-sm text-muted">None selected.</p> : (
          <div className="space-y-1.5">
            {lineup.reserves.map((rid) => {
              const p = byId.get(rid)
              if (!p) return null
              return (
                <div key={rid} className="flex items-center gap-2 rounded-xl border border-line bg-surface py-1.5 pl-3 pr-1">
                  <PlayerAvatar name={p.name} jersey={p.jersey} className="!h-8 !w-8 text-xs" />
                  <p className="min-w-0 flex-1 truncate text-sm">{p.name} <span className="text-muted">· {PLAYER_ROLES[p.role]}</span></p>
                  <Button size="sm" variant="ghost" disabled={lineup.xi.length >= 11} onClick={() => setLineup({ ...lineup, xi: [...lineup.xi, rid], reserves: lineup.reserves.filter((x) => x !== rid) })}>To XI</Button>
                  <IconButton label={`Remove ${p.name} from reserves`} className="!h-9 !w-9 text-muted" onClick={() => setLineup({ ...lineup, reserves: lineup.reserves.filter((x) => x !== rid) })}><UserMinus size={18} /></IconButton>
                </div>
              )
            })}
          </div>
        )}
      </Section>

      <Section title={`Rest of squad (${others.length})`}>
        {others.length === 0 ? <p className="text-sm text-muted">Everyone is selected.</p> : (
          <div className="space-y-1.5">
            {others.map((p) => (
              <div key={p.id} className="flex items-center gap-2 rounded-xl border border-dashed border-line py-1.5 pl-3 pr-1">
                <PlayerAvatar name={p.name} jersey={p.jersey} className="!h-8 !w-8 text-xs" />
                <p className="min-w-0 flex-1 truncate text-sm">{p.name} <span className="text-muted">· {PLAYER_ROLES[p.role]}</span></p>
                <Button size="sm" variant="ghost" icon={<UserPlus size={16} />} disabled={lineup.xi.length >= 11} onClick={() => setLineup({ ...lineup, xi: [...lineup.xi, p.id] })}>XI</Button>
                <Button size="sm" variant="ghost" onClick={() => setLineup({ ...lineup, reserves: [...lineup.reserves, p.id] })}>Reserve</Button>
              </div>
            ))}
          </div>
        )}
      </Section>

      <ActionSheet open={menu} onClose={() => setMenu(false)} title={lineup.name} actions={[
        { label: 'New lineup', icon: <Plus size={18} />, onClick: () => addLineup() },
        { label: 'Duplicate this lineup', icon: <Copy size={18} />, onClick: () => addLineup(lineup) },
        { label: 'Rename', icon: <Pencil size={18} />, onClick: () => setRenaming(lineup.name) },
        ...(team.lineups.length > 1 ? [{
          label: 'Delete lineup', icon: <Trash2 size={18} />, danger: true, onClick: async () => {
            if (await confirmDialog({ title: `Delete ${lineup.name}?`, confirm: 'Delete', danger: true })) {
              const rest = team.lineups.filter((l) => l.id !== lineup.id)
              save({ lineups: rest, activeLineupId: rest[0].id })
            }
          },
        }] : []),
      ]} />
      <Sheet open={renaming !== null} onClose={() => setRenaming(null)} title="Rename lineup"
        footer={<Button variant="primary" className="flex-1" onClick={() => { setLineup({ ...lineup, name: renaming?.trim() || lineup.name }); setRenaming(null) }}>Save</Button>}>
        <Label label="Name"><Input value={renaming ?? ''} maxLength={40} onChange={(e) => setRenaming(e.target.value)} /></Label>
      </Sheet>
    </>
  )
}

function TeamDetails({ team, save, onDelete }: { team: Team; save: (patch: Partial<Team>) => void; onDelete: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const onLogo = async (file?: File) => {
    if (!file) return
    try {
      save({ logo: await resizeImage(file) })
      toast('Logo updated')
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }
  return (
    <>
      <Label label="Team name"><Input value={team.name} maxLength={40} onChange={(e) => save({ name: e.target.value })} /></Label>
      <Label label="Short name" hint="Shown on badges when there is no logo."><Input value={team.shortName} maxLength={4} onChange={(e) => save({ shortName: e.target.value.toUpperCase() })} /></Label>
      <Label group label="Colour">
        <div className="flex flex-wrap gap-2">
          {TEAM_COLORS.map((c) => (
            <button key={c} type="button" aria-label={`Colour ${c}`} onClick={() => save({ color: c })}
              className={cx('h-10 w-10 rounded-full border-2', team.color === c ? 'border-ink' : 'border-transparent')} style={{ background: c }} />
          ))}
        </div>
      </Label>
      <div className="mb-6">
        <span className="mb-1.5 block text-sm font-medium">Logo (optional)</span>
        <div className="flex items-center gap-3">
          <TeamBadge team={team} size={56} />
          <Button size="sm" icon={<ImagePlus size={16} />} onClick={() => fileRef.current?.click()}>Choose image</Button>
          {team.logo && <Button size="sm" variant="ghost" onClick={() => save({ logo: undefined })}>Remove</Button>}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onLogo(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        <p className="mt-1 text-xs text-muted">Stored on this device as a small 128 px image.</p>
      </div>
      <Button variant="danger" icon={<Trash2 size={16} />} onClick={onDelete}>Delete team</Button>
    </>
  )
}
