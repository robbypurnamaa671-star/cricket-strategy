import { ChevronRight, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Card, Empty, Input, Label, Page, Sheet } from '../components/ui'
import { createTeam } from '../lib/actions'
import { useData } from '../lib/store'
import type { Team } from '../lib/types'
import { cx, initials } from '../lib/util'

export function TeamBadge({ team, size = 44 }: { team: Pick<Team, 'name' | 'shortName' | 'color' | 'logo'>; size?: number }) {
  if (team.logo) return <img src={team.logo} alt="" className="shrink-0 rounded-xl object-cover" style={{ width: size, height: size }} />
  return (
    <span className="flex shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white" style={{ width: size, height: size, background: team.color }}>
      {(team.shortName || initials(team.name)).slice(0, 3)}
    </span>
  )
}

export function PlayerAvatar({ name, jersey, className }: { name: string; jersey?: string; className?: string }) {
  return (
    <span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-bold tabular-nums', className)}>
      {jersey || initials(name)}
    </span>
  )
}

export default function Teams() {
  const { teams } = useData()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const create = () => {
    const id = createTeam(name)
    setOpen(false)
    setName('')
    nav(`/teams/${id}`)
  }
  return (
    <Page title="Teams" subtitle={`${teams.length} team${teams.length === 1 ? '' : 's'}`}
      actions={<Button variant="primary" size="sm" icon={<Plus size={18} />} onClick={() => setOpen(true)}>New</Button>}>
      {teams.length === 0 ? (
        <Empty icon={<Users size={30} />} title="No teams yet" text="Add your squad, pick a playing XI and set the batting order."
          action={<Button variant="primary" onClick={() => setOpen(true)}>Create a team</Button>} />
      ) : (
        <div className="space-y-2">
          {teams.map((t) => {
            const lineup = t.lineups.find((l) => l.id === t.activeLineupId) ?? t.lineups[0]
            const captain = t.players.find((p) => p.id === t.captainId)
            const keeper = t.players.find((p) => p.id === t.keeperId)
            return (
              <Card key={t.id} onClick={() => nav(`/teams/${t.id}`)} className="flex items-center gap-3">
                <TeamBadge team={t} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{t.name}</p>
                  <p className="truncate text-xs text-muted">
                    {t.players.length} players · {t.lineups.length} lineup{t.lineups.length === 1 ? '' : 's'} · XI {lineup?.xi.length ?? 0}/11
                  </p>
                  {(captain || keeper) && (
                    <p className="truncate text-xs text-muted">{captain && `C: ${captain.name}`}{captain && keeper && ' · '}{keeper && `WK: ${keeper.name}`}</p>
                  )}
                </div>
                <ChevronRight size={18} className="text-muted" />
              </Card>
            )
          })}
        </div>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="New team" footer={<Button variant="primary" className="flex-1" onClick={create}>Create team</Button>}>
        <Label label="Team name">
          <Input autoFocus value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="e.g. Riverside CC 2nd XI" onKeyDown={(e) => e.key === 'Enter' && create()} />
        </Label>
      </Sheet>
    </Page>
  )
}
