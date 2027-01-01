import { BookOpen, ChevronRight, ClipboardList, Plus, Settings as Cog, Swords, Target, Users, X } from 'lucide-react'
import { useNavigate } from 'react-router'
import { FormationThumb } from '../components/FormationCard'
import { Logo } from '../components/Logo'
import { Badge, Button, Card, Empty, IconButton, Page, Section } from '../components/ui'
import { createMatchPlan } from '../lib/actions'
import { formatShort } from '../lib/cricket'
import { setPrefs, useData } from '../lib/store'
import { TOPICS } from '../content/library'
import { formatDate, timeAgo } from '../lib/util'
import { TeamBadge } from './Teams'

export default function Home() {
  const d = useData()
  const nav = useNavigate()
  const matches = d.matchPlans.filter((m) => !m.archived).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3)
  const recentFormations = d.formations.slice().sort((a, b) => (b.lastUsedAt ?? b.updatedAt) - (a.lastUsedAt ?? a.updatedAt)).slice(0, 6)
  const bookmarks = TOPICS.filter((t) => d.prefs.bookmarks.includes(t.id)).slice(0, 4)

  const newMatch = () => nav(`/match/${createMatchPlan()}`)

  return (
    <Page
      title={<span className="flex items-center gap-2"><Logo size={28} />Cricket Strategy</span>}
      actions={<IconButton label="Settings" onClick={() => nav('/settings')}><Cog size={21} /></IconButton>}
    >
      {!d.prefs.onboarded && (
        <Card className="anim-pop relative mb-5 border-accent/40 bg-accent-soft/50">
          <button type="button" aria-label="Dismiss" className="absolute right-2 top-2 p-2 text-muted" onClick={() => setPrefs({ onboarded: true })}><X size={18} /></button>
          <p className="pr-8 font-semibold">Welcome to your tactics board</p>
          <p className="mt-1 text-sm text-muted">
            An example team, fields, plans and scenarios are loaded so you can see how everything fits together. Edit them, or clear them
            in Settings and start fresh. Everything stays on this device.
          </p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="primary" onClick={() => { setPrefs({ onboarded: true }); nav('/board') }}>Open the board</Button>
            <Button size="sm" onClick={() => { setPrefs({ onboarded: true }); nav('/settings') }}>Data options</Button>
          </div>
        </Card>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3">
        <button type="button" onClick={newMatch} className="flex flex-col items-start gap-6 rounded-2xl bg-accent p-4 text-left text-accent-ink transition active:scale-[0.98]">
          <Plus size={24} />
          <span><span className="block font-semibold">New match plan</span><span className="text-xs opacity-80">Team, fields, bowling, notes</span></span>
        </button>
        <button type="button" onClick={() => nav('/board?new=1')} className="flex flex-col items-start gap-6 rounded-2xl border border-line bg-surface p-4 text-left transition active:scale-[0.98]">
          <Target size={24} className="text-accent" />
          <span><span className="block font-semibold">New field</span><span className="text-xs text-muted">Drag fielders into place</span></span>
        </button>
      </div>

      <Section title="Recent match plans" action={<Button size="sm" variant="ghost" onClick={() => nav('/plans/matches')}>All <ChevronRight size={16} /></Button>}>
        {matches.length ? (
          <div className="space-y-2">
            {matches.map((m) => (
              <Card key={m.id} onClick={() => nav(`/match/${m.id}`)} className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-2"><Swords size={20} className="text-accent" /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{m.title}</p>
                  <p className="truncate text-xs text-muted">{m.opponent ? `vs ${m.opponent} · ` : ''}{m.date ? formatDate(m.date) : `Edited ${timeAgo(m.updatedAt)}`}</p>
                </div>
                <Badge>{formatShort(m.format)}</Badge>
              </Card>
            ))}
          </div>
        ) : (
          <Empty title="No match plans yet" text="Prepare your next game: XI, batting order, bowling plan and fields." action={<Button variant="primary" onClick={newMatch}>Create a match plan</Button>} />
        )}
      </Section>

      <Section title="Recently used fields" action={<Button size="sm" variant="ghost" onClick={() => nav('/board')}>Board <ChevronRight size={16} /></Button>}>
        {recentFormations.length ? (
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {recentFormations.map((f) => (
              <button key={f.id} type="button" onClick={() => nav(`/board/${f.id}`)} className="w-32 shrink-0 text-left active:opacity-80">
                <FormationThumb f={f} />
                <p className="mt-1.5 line-clamp-2 text-xs font-medium leading-tight">{f.name}</p>
              </button>
            ))}
          </div>
        ) : (
          <Empty title="No formations saved" action={<Button onClick={() => nav('/board?new=1')}>Create one</Button>} />
        )}
      </Section>

      <Section title="Teams" action={<Button size="sm" variant="ghost" onClick={() => nav('/teams')}>Manage <ChevronRight size={16} /></Button>}>
        {d.teams.length ? (
          <div className="space-y-2">
            {d.teams.slice(0, 3).map((t) => {
              const xi = (t.lineups.find((l) => l.id === t.activeLineupId) ?? t.lineups[0])?.xi.length ?? 0
              const captain = t.players.find((p) => p.id === t.captainId)
              return (
                <Card key={t.id} onClick={() => nav(`/teams/${t.id}`)} className="flex items-center gap-3">
                  <TeamBadge team={t} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{t.name}</p>
                    <p className="truncate text-xs text-muted">{t.players.length} players · XI {xi}/11{captain ? ` · Capt. ${captain.name}` : ''}</p>
                  </div>
                  <ChevronRight size={18} className="text-muted" />
                </Card>
              )
            })}
          </div>
        ) : (
          <Empty icon={<Users size={28} />} title="No teams yet" action={<Button onClick={() => nav('/teams')}>Add a team</Button>} />
        )}
      </Section>

      <Section title="Saved strategies">
        <div className="grid grid-cols-2 gap-3">
          <Tile label="Batting plans" n={d.battingPlans.length} onClick={() => nav('/plans/batting')} />
          <Tile label="Bowling profiles" n={d.bowlingProfiles.length} onClick={() => nav('/plans/bowling')} />
          <Tile label="Over-by-over plans" n={d.overPlans.length} onClick={() => nav('/plans/bowling')} />
          <Tile label="Match scenarios" n={d.scenarios.length} onClick={() => nav('/plans/scenarios')} />
        </div>
      </Section>

      <Section title="Strategy library">
        <Card onClick={() => nav('/library')} className="flex items-center gap-3">
          <BookOpen size={22} className="shrink-0 text-accent" />
          <div className="flex-1">
            <p className="font-medium">{TOPICS.length} tactics topics, offline</p>
            <p className="text-xs text-muted">Fielding positions, powerplays, death bowling, captaincy and more</p>
          </div>
          <ChevronRight size={18} className="text-muted" />
        </Card>
        {bookmarks.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {bookmarks.map((t) => (
              <button key={t.id} type="button" onClick={() => nav(`/library/${t.id}`)} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm">
                {t.title}
              </button>
            ))}
          </div>
        )}
      </Section>
    </Page>
  )
}

function Tile({ label, n, onClick }: { label: string; n: number; onClick: () => void }) {
  return (
    <Card onClick={onClick} className="!p-3">
      <ClipboardList size={18} className="mb-3 text-accent" />
      <p className="text-2xl font-bold tabular-nums">{n}</p>
      <p className="text-xs text-muted">{label}</p>
    </Card>
  )
}
