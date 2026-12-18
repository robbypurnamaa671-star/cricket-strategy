import { useData } from '../lib/store'
import type { Player } from '../lib/types'
import { Label, Select } from './ui'

/** Optional link from a plan to a team and player. Picking a player fills in name and hand. */
export function PlayerLink({
  teamId, playerId, onChange, filter,
}: {
  teamId?: string
  playerId?: string
  onChange: (teamId: string | undefined, player: Player | undefined) => void
  filter?: (p: Player) => boolean
}) {
  const { teams } = useData()
  const team = teams.find((t) => t.id === teamId)
  const players = (team?.players ?? []).filter((p) => !filter || filter(p) || p.id === playerId)
  return (
    <div className="grid grid-cols-2 gap-3">
      <Label label="Team">
        <Select value={teamId ?? ''} onChange={(v) => onChange(v || undefined, undefined)}
          options={[{ value: '', label: 'None' }, ...teams.map((t) => ({ value: t.id, label: t.name }))]} />
      </Label>
      <Label label="Player">
        <Select value={playerId ?? ''} onChange={(v) => onChange(teamId, players.find((p) => p.id === v))}
          options={[{ value: '', label: team ? 'Choose…' : 'Pick a team' }, ...players.map((p) => ({ value: p.id, label: p.name }))]} />
      </Label>
    </div>
  )
}
