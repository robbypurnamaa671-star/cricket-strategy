import { Bookmark, Scale, Target } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { CricketField } from '../components/CricketField'
import { Badge, Button, Card, Empty, IconButton, Page, Section, Segmented } from '../components/ui'
import { LIB_CATEGORIES, topicById } from '../content/library'
import { POSITIONS } from '../lib/field'
import { setPrefs, useData } from '../lib/store'
import type { Hand } from '../lib/types'
import { cx } from '../lib/util'

export default function LibraryTopic() {
  const { topic: id } = useParams()
  const { prefs, formations } = useData()
  const nav = useNavigate()
  const t = id ? topicById(id) : undefined
  if (!t) return <Page title="Library" back="/library"><Empty title="Topic not found" /></Page>
  const marked = prefs.bookmarks.includes(t.id)
  const toggle = () => setPrefs({ bookmarks: marked ? prefs.bookmarks.filter((b) => b !== t.id) : [...prefs.bookmarks, t.id] })
  const formation = formations.find((f) => f.id === t.formationId)
  const cat = LIB_CATEGORIES.find((c) => c.id === t.category)

  return (
    <Page title={t.title} subtitle={cat?.title} back
      actions={<IconButton label={marked ? 'Remove bookmark' : 'Bookmark'} onClick={toggle}><Bookmark size={20} className={cx(marked && 'fill-gold text-gold')} /></IconButton>}>
      <p className="mb-5 text-[15px] leading-relaxed">{t.summary}</p>

      {t.special === 'positions' && <PositionsGuide />}
      {t.special === 'rules' && <RulesGuide />}

      {t.special !== 'rules' && (
        <>
          <Section title="Tactical purpose"><p className="leading-relaxed">{t.purpose}</p></Section>
          <Section title="When it is used"><p className="leading-relaxed">{t.when}</p></Section>
          {t.examples.length > 0 && (
            <Section title="Practical examples">
              <ul className="space-y-2">{t.examples.map((e) => <li key={e} className="flex gap-2 leading-relaxed"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{e}</li>)}</ul>
            </Section>
          )}
          {(t.pros.length > 0 || t.cons.length > 0) && (
            <div className="mb-6 grid gap-3 sm:grid-cols-2">
              <Card>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-accent">Advantages</p>
                <ul className="space-y-1.5 text-sm">{t.pros.map((e) => <li key={e}>{e}</li>)}</ul>
              </Card>
              <Card>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-warn">Possible weaknesses</p>
                <ul className="space-y-1.5 text-sm">{t.cons.map((e) => <li key={e}>{e}</li>)}</ul>
              </Card>
            </div>
          )}
        </>
      )}

      {formation && (
        <Card className="mb-6">
          <p className="text-sm font-semibold">See it on the board</p>
          <div className="mx-auto my-3 max-w-[280px]"><CricketField fielders={formation.fielders} hand={formation.hand} showLabels={false} /></div>
          <Button variant="primary" className="w-full" icon={<Target size={18} />} onClick={() => nav(`/board/${formation.id}`)}>Open “{formation.name}”</Button>
        </Card>
      )}
      <p className="text-xs text-muted">Tactical guidance is general coaching advice, not a rule. Check your competition&apos;s playing conditions for regulations.</p>
    </Page>
  )
}

function PositionsGuide() {
  const [sel, setSel] = useState('slip1')
  const [hand, setHand] = useState<Hand>('R')
  const p = POSITIONS.find((x) => x.key === sel)!
  return (
    <>
      <Card className="mb-4 !p-3">
        <Segmented className="mb-3" value={hand} onChange={setHand} options={[{ value: 'R', label: 'Right-handed batter' }, { value: 'L', label: 'Left-handed batter' }]} />
        <div className="mx-auto max-w-[360px]">
          <CricketField fielders={[]} hand={hand} highlightKey={sel} showLabels={false} />
        </div>
        <div className="mt-3 flex items-center gap-2">
          <p className="flex-1 font-semibold">{p.name}</p>
          <Badge tone={p.depth === 'deep' ? 'warn' : p.depth === 'close' ? 'gold' : 'accent'}>{p.depth === 'deep' ? 'Boundary' : p.depth === 'close' ? 'Close catcher' : 'Inside the ring'}</Badge>
        </div>
        <p className="mt-1 text-sm text-muted">{p.about}</p>
      </Card>
      <Section title="All positions">
        {(['close', 'ring', 'deep'] as const).map((depth) => (
          <div key={depth} className="mb-3">
            <p className="mb-1.5 text-xs text-muted">{depth === 'close' ? 'Close to the bat' : depth === 'ring' ? 'Inside the circle' : 'In the deep'}</p>
            <div className="flex flex-wrap gap-2">
              {POSITIONS.filter((x) => x.depth === depth).map((x) => (
                <button key={x.key} type="button" onClick={() => { setSel(x.key); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                  className={cx('h-9 rounded-full border px-3 text-sm', x.key === sel ? 'border-accent bg-accent-soft' : 'border-line bg-surface')}>
                  {x.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </Section>
    </>
  )
}

function RulesGuide() {
  const { rules } = useData()
  const ph = (list: { from: number; to: number; maxOutside: number }[]) => list.map((p) => `Overs ${p.from}\u2013${p.to}: up to ${p.maxOutside} outside the circle`)
  return (
    <>
      <Card className="mb-4 flex gap-3 !border-accent/40">
        <Scale size={20} className="mt-0.5 shrink-0 text-accent" />
        <p className="text-sm">
          <span className="font-semibold">Regulation, not tactic.</span> This page separates the Laws of Cricket (MCC, apply everywhere) from
          competition playing conditions (ICC, leagues and clubs set their own). The limits below are what the tactics board checks; edit them in{' '}
          <Link className="text-accent underline" to="/settings">Settings</Link> to match your competition.
        </p>
      </Card>
      <Section title="All cricket (Laws of Cricket)">
        <ul className="space-y-2 text-[15px] leading-relaxed">
          <li>At the moment the ball is delivered, no more than <b>{rules.maxBehindSquareLeg} fielders</b>, not counting the wicket-keeper, may be behind the popping crease on the leg (on) side (Law 28.4).</li>
          <li>No fielder may stand on or over the pitch until the ball has reached the bat or passed the batter (Law 28.5).</li>
          <li>Fielders may not make significant movements after the bowler starts the run-up, apart from small adjustments (Law 28.6).</li>
        </ul>
      </Section>
      <Section title="T20 (board setting)">
        <ul className="list-disc space-y-1 pl-5">{ph(rules.t20).map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="mt-2 text-sm text-muted">ICC men&apos;s T20Is: two outside the circle in overs 1\u20136, five after that. In shortened matches the powerplay is cut proportionally. A side behind the over rate must bring an extra fielder inside the circle for the rest of the innings.</p>
      </Section>
      <Section title="ODI / 50 overs (board setting)">
        <ul className="list-disc space-y-1 pl-5">{ph(rules.odi).map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="mt-2 text-sm text-muted">ICC men&apos;s ODIs: two out in overs 1\u201310, four in overs 11\u201340, five in overs 41\u201350.</p>
      </Section>
      <Section title="Leg-side limit in limited-overs internationals">
        <p className="leading-relaxed">ICC ODI and T20I playing conditions also allow no more than <b>{rules.maxLegSideLimitedOvers} fielders on the leg side</b> at the moment of delivery.</p>
      </Section>
      <Section title="Tests and multi-day">
        <p className="leading-relaxed">No inner-circle limits. The Laws above still apply, so a field with three men behind square on the leg side is illegal in any format.</p>
      </Section>
      <Section title="Club and local cricket (board setting)">
        <ul className="list-disc space-y-1 pl-5">{ph(rules.local).map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="mt-2 text-sm text-muted">Leagues set their own playing conditions: overs per innings, powerplay length, circle size and bowler limits differ widely. Set your league&apos;s values in Settings.</p>
      </Section>
      <p className="mb-4 text-xs text-muted">Sources: MCC Laws of Cricket (2017 Code, 4th edition 2026), Law 28; ICC men&apos;s ODI and T20I standard playing conditions as of late 2026. Always defer to the umpires and your competition&apos;s regulations.</p>
    </>
  )
}
