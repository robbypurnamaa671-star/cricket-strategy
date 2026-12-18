import {
  AlertTriangle, CheckCircle2, Copy, FlipHorizontal2, Info, MoreVertical, Plus, Redo2, RotateCcw, Tag, Trash2, Undo2, ZoomIn, ZoomOut,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { CricketField } from '../components/CricketField'
import {
  ActionSheet, Badge, Button, Card, Empty, IconButton, Input, Label, Page, Select, Sheet, TextArea, Toggle, confirmDialog,
} from '../components/ui'
import { CATEGORIES, FORMATS, PLAYER_ROLES } from '../lib/cricket'
import {
  POSITIONS, checkField, constrain, defaultField, describePoint, isOutsideRing, isLegSide, mirrorFielders, phasesFor, positionXY, POPPING_Y,
} from '../lib/field'
import { duplicate, patchItem, removeItem, setPrefs, useData } from '../lib/store'
import { toast } from '../lib/toast'
import type { Fielder, Formation, FormationCategory, Format, Hand, Player } from '../lib/types'
import { cx, uid } from '../lib/util'

interface Snap {
  fielders: Fielder[]
  hand: Hand
}

function defaultPhase(f: Formation, count: number) {
  if (count <= 1) return 0
  if (f.category === 'powerplay') return 0
  if (f.category === 'death' || f.category === 'boundary') return count - 1
  if (f.category === 'middle' || f.category === 'spin') return Math.min(1, count - 1)
  return 0
}

export default function BoardEditor() {
  const { id } = useParams()
  const data = useData()
  const nav = useNavigate()
  const f = data.formations.find((x) => x.id === id)
  const { prefs, rules } = data

  const [selected, setSelected] = useState<string | null>(null)
  const [zoom, setZoom] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [hist, setHist] = useState<{ id?: string; undo: Snap[]; redo: Snap[] }>({ undo: [], redo: [] })
  const history = hist.id === id ? hist : { id, undo: [] as Snap[], redo: [] as Snap[] }

  const format = f?.format ?? 'any'
  const phases = useMemo(() => phasesFor(format, rules), [format, rules])
  const [phaseSel, setPhaseSel] = useState<{ key: string; idx: number } | null>(null)
  const phaseKey = `${id}:${format}`
  const phaseIdx = phaseSel?.key === phaseKey ? phaseSel.idx : f ? defaultPhase(f, phases.length) : 0
  const setPhaseIdx = (idx: number) => setPhaseSel({ key: phaseKey, idx })

  useEffect(() => {
    if (id) patchItem('formations', id, { lastUsedAt: Date.now() }, false)
  }, [id])

  const team = data.teams.find((t) => t.id === f?.teamId)
  const players = useMemo(() => new Map<string, Player>((team?.players ?? []).map((p) => [p.id, p])), [team])

  const commit = (next: Snap) => {
      if (!f) return
      setHist({ id: f.id, undo: [...history.undo.slice(-59), { fielders: f.fielders, hand: f.hand }], redo: [] })
      patchItem('formations', f.id, { fielders: next.fielders, hand: next.hand })
  }

  const onDragEnd = (fid: string, x: number, y: number) => {
      if (!f) return
      const me = f.fielders.find((m) => m.id === fid)!
      const others = f.fielders.filter((m) => m.id !== fid)
      const c = constrain(x, y, others, me.kind === 'bowler')
      const fielders = f.fielders.map((m) => {
        if (m.id !== fid) return m
        const next = { ...m, ...c }
        if (m.autoLabel && m.kind === 'fielder') next.label = describePoint(c.x, c.y, f.hand).name
        return next
      })
      commit({ fielders, hand: f.hand })
  }

  if (!f) {
    return (
      <Page title="Formation" back="/board">
        <Empty title="This formation no longer exists" action={<Button onClick={() => nav('/board')}>Back to board</Button>} />
      </Page>
    )
  }

  const phase = phases[Math.min(phaseIdx, phases.length - 1)]
  const check = checkField(f.fielders, f.hand, f.format, phase?.maxOutside ?? null, rules)
  const warnIds = new Set<string>()
  if (phase?.maxOutside != null && check.outside > phase.maxOutside)
    f.fielders.forEach((m) => m.kind === 'fielder' && isOutsideRing(m.x, m.y) && warnIds.add(m.id))
  if (check.behindSquareLeg > rules.maxBehindSquareLeg)
    f.fielders.forEach((m) => m.kind !== 'keeper' && isLegSide(m.x, f.hand) && m.y < POPPING_Y && warnIds.add(m.id))

  const sel = f.fielders.find((m) => m.id === selected)
  const patchSel = (patch: Partial<Fielder>) => commit({ fielders: f.fielders.map((m) => (m.id === sel!.id ? { ...m, ...patch } : m)), hand: f.hand })

  const doUndo = () => {
    const s = history.undo[history.undo.length - 1]
    if (!s) return
    setHist({ id: f.id, undo: history.undo.slice(0, -1), redo: [...history.redo, { fielders: f.fielders, hand: f.hand }] })
    patchItem('formations', f.id, s)
  }
  const doRedo = () => {
    const s = history.redo[history.redo.length - 1]
    if (!s) return
    setHist({ id: f.id, undo: [...history.undo, { fielders: f.fielders, hand: f.hand }], redo: history.redo.slice(0, -1) })
    patchItem('formations', f.id, s)
  }
  const flipHand = () => {
    commit({ fielders: mirrorFielders(f.fielders), hand: f.hand === 'R' ? 'L' : 'R' })
    toast(`Field mirrored for a ${f.hand === 'R' ? 'left' : 'right'}-handed batter`)
  }
  const reset = async () => {
    if (await confirmDialog({ title: 'Reset to the default field?', text: 'Markers return to the standard arrangement. You can undo this.', confirm: 'Reset' })) {
      commit({ fielders: defaultField(f.hand), hand: f.hand })
      setSelected(null)
    }
  }
  const addFielder = () => {
    const c = constrain(0.5, 0.78, f.fielders)
    const nf: Fielder = { id: uid(), label: describePoint(c.x, c.y, f.hand).name, autoLabel: true, x: c.x, y: c.y, kind: 'fielder' }
    commit({ fielders: [...f.fielders, nf], hand: f.hand })
    setSelected(nf.id)
  }
  const removeSel = () => {
    commit({ fielders: f.fielders.filter((m) => m.id !== sel!.id), hand: f.hand })
    setSelected(null)
  }
  const snapTo = (key: string) => {
    const p = POSITIONS.find((x) => x.key === key)!
    const xy = positionXY(p, f.hand)
    const c = constrain(xy.x, xy.y, f.fielders.filter((m) => m.id !== sel!.id))
    patchSel({ ...c, label: p.name, autoLabel: true })
  }

  const usedPlayers = new Set(f.fielders.map((m) => m.playerId).filter(Boolean))

  return (
    <Page
      title={f.name}
      subtitle={`${CATEGORIES[f.category]?.label ?? 'Custom'} · ${f.format === 'any' ? 'Any format' : FORMATS.find((x) => x.id === f.format)?.label}`}
      back="/board"
      actions={
        <>
          <IconButton label="Undo" onClick={doUndo} disabled={!history.undo.length}><Undo2 size={20} /></IconButton>
          <IconButton label="Redo" onClick={doRedo} disabled={!history.redo.length}><Redo2 size={20} /></IconButton>
          <IconButton label="More" onClick={() => setMenuOpen(true)}><MoreVertical size={20} /></IconButton>
        </>
      }
      noPad
    >
      {/* toolbar */}
      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto px-3 py-2">
        <ToolBtn icon={<FlipHorizontal2 size={18} />} onClick={flipHand}>{f.hand === 'R' ? 'RHB' : 'LHB'}</ToolBtn>
        <ToolBtn icon={zoom ? <ZoomOut size={18} /> : <ZoomIn size={18} />} onClick={() => setZoom(!zoom)} active={zoom}>{zoom ? 'Full field' : 'Close-in'}</ToolBtn>
        <ToolBtn icon={<Tag size={18} />} onClick={() => setPrefs({ showLabels: !prefs.showLabels })} active={prefs.showLabels}>Labels</ToolBtn>
        <ToolBtn icon={<RotateCcw size={18} />} onClick={reset}>Reset</ToolBtn>
        <ToolBtn icon={<Info size={18} />} onClick={() => setDetailsOpen(true)}>Details</ToolBtn>
      </div>

      {/* field */}
      <div className="mx-auto px-2" style={{ maxWidth: 'min(100%, max(320px, calc(100dvh - 290px)))' }}>
        <CricketField
          fielders={f.fielders}
          hand={f.hand}
          players={players}
          showLabels={prefs.showLabels}
          showRing={prefs.showRing}
          markerText={prefs.markerText}
          selectedId={selected}
          warnIds={warnIds}
          onSelect={setSelected}
          onDragEnd={onDragEnd}
          zoom={zoom}
        />
      </div>

      <div className="mx-auto max-w-3xl px-4 pt-3">
        {/* selected fielder panel */}
        {sel ? (
          <Card className="anim-pop mb-4">
            <div className="mb-3 flex items-center gap-2">
              <span className={cx('h-3 w-3 rounded-full', sel.kind === 'keeper' ? 'bg-gold' : sel.kind === 'bowler' ? 'bg-sky-400' : 'bg-white ring-1 ring-line')} />
              <p className="flex-1 font-semibold">{sel.label}</p>
              <Badge>{isOutsideRing(sel.x, sel.y) ? 'Outside circle' : 'Inside circle'}</Badge>
              {sel.kind === 'fielder' && isLegSide(sel.x, f.hand) && <Badge>Leg side</Badge>}
            </div>
            {sel.kind === 'fielder' && (
              <Label label="Move to a named position">
                <Select value="" onChange={(k) => k && snapTo(k)}
                  options={[{ value: '', label: 'Choose a position…' }, ...POSITIONS.filter((p) => p.key !== 'wk' && p.key !== 'bowler').map((p) => ({ value: p.key, label: `${p.name} (${p.depth})` }))]} />
              </Label>
            )}
            <Label label="Label" hint={sel.autoLabel ? 'Updates automatically when you drag this marker.' : 'Custom label: kept when you drag.'}>
              <Input value={sel.label} maxLength={32} onChange={(e) => patchSel({ label: e.target.value, autoLabel: false })} />
            </Label>
            {sel.kind === 'fielder' && !sel.autoLabel && (
              <Button size="sm" className="-mt-2 mb-4" onClick={() => patchSel({ label: describePoint(sel.x, sel.y, f.hand).name, autoLabel: true })}>
                Name from position
              </Button>
            )}
            <Label label="Player">
              {team ? (
                <Select value={sel.playerId ?? ''} onChange={(v) => patchSel({ playerId: v || undefined })}
                  options={[{ value: '', label: 'Unassigned' }, ...team.players.map((p) => ({
                    value: p.id, label: `${p.jersey ? '#' + p.jersey + ' ' : ''}${p.name} · ${PLAYER_ROLES[p.role]}${usedPlayers.has(p.id) && p.id !== sel.playerId ? ' (placed)' : ''}`,
                  }))]} />
              ) : (
                <Select value="" onChange={(v) => v && patchItem('formations', f.id, { teamId: v })}
                  options={[{ value: '', label: data.teams.length ? 'Link a team to assign players…' : 'No teams yet' }, ...data.teams.map((t) => ({ value: t.id, label: t.name }))]} />
              )}
            </Label>
            <Label label="Note for this fielder">
              <Input value={sel.note ?? ''} maxLength={120} placeholder="e.g. Save the single, dive both ways" onChange={(e) => patchSel({ note: e.target.value })} />
            </Label>
            <div className="flex gap-2">
              {sel.kind === 'fielder' && <Button variant="danger" size="sm" icon={<Trash2 size={16} />} onClick={removeSel}>Remove marker</Button>}
              <Button size="sm" className="ml-auto" onClick={() => setSelected(null)}>Done</Button>
            </div>
          </Card>
        ) : (
          <p className="mb-3 text-center text-xs text-muted">Drag a marker to move it. Tap a marker to edit it. Use Close-in for the slip cordon.</p>
        )}

        {/* restriction summary */}
        <Card className="mb-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">Field check</p>
            {phases.length > 1 ? (
              <Select className="!h-9 max-w-[55%] text-sm" value={String(phaseIdx)} onChange={(v) => setPhaseIdx(Number(v))}
                options={phases.map((p, i) => ({ value: String(i), label: `${p.label} · ${p.maxOutside} out` }))} />
            ) : (
              <Badge>{f.format === 'test' ? 'Test: no circle limit' : 'Pick a format in Details'}</Badge>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Outside circle" value={`${check.outside}${phase?.maxOutside != null ? ' / ' + phase.maxOutside : ''}`} warn={phase?.maxOutside != null && check.outside > phase.maxOutside} />
            <Stat label="Off / Leg" value={`${check.offSide} / ${check.legSide}`} warn={(f.format === 'odi' || f.format === 't20') && check.legSide > rules.maxLegSideLimitedOvers} />
            <Stat label="Behind sq. leg" value={`${check.behindSquareLeg} / ${rules.maxBehindSquareLeg}`} warn={check.behindSquareLeg > rules.maxBehindSquareLeg} />
          </div>
          {check.issues.length ? (
            <ul className="mt-3 space-y-1.5">
              {check.issues.map((i) => (
                <li key={i} className="flex gap-2 text-sm text-warn"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{i}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 flex items-center gap-2 text-sm text-accent"><CheckCircle2 size={16} />No common restriction is broken.</p>
          )}
          <p className="mt-3 text-xs text-muted">
            Planning aid only, not an official ruling. Limits follow ICC men&apos;s playing conditions by default and can be changed in
            Settings for your competition. <Link to="/library/rules-fielding-restrictions" className="text-accent underline">Read the rules</Link>
          </p>
        </Card>

        {f.fielders.length < 11 && (
          <Button className="mb-4 w-full" icon={<Plus size={18} />} onClick={addFielder}>Add fielder ({f.fielders.length}/11)</Button>
        )}

        {f.description && (
          <Card className="mb-4">
            <p className="text-sm font-semibold">Plan notes</p>
            <p className="mt-1 whitespace-pre-line text-sm text-muted">{f.description}</p>
          </Card>
        )}
      </div>

      <DetailsSheet f={f} open={detailsOpen} onClose={() => setDetailsOpen(false)} />
      <ActionSheet open={menuOpen} onClose={() => setMenuOpen(false)} title={f.name} actions={[
        { label: 'Edit name and details', icon: <Info size={18} />, onClick: () => setDetailsOpen(true) },
        { label: 'Save a copy', icon: <Copy size={18} />, onClick: () => { const nid = duplicate('formations', f.id); toast('Copy saved'); if (nid) nav(`/board/${nid}`, { replace: true }) } },
        { label: 'Mirror for other-handed batter', icon: <FlipHorizontal2 size={18} />, onClick: flipHand },
        { label: 'Reset to default field', icon: <RotateCcw size={18} />, onClick: reset },
        {
          label: 'Delete formation', icon: <Trash2 size={18} />, danger: true, onClick: async () => {
            if (await confirmDialog({ title: 'Delete formation?', text: 'This cannot be undone.', confirm: 'Delete', danger: true })) {
              removeItem('formations', f.id)
              nav('/board', { replace: true })
            }
          },
        },
      ]} />
    </Page>
  )
}

function ToolBtn({ icon, children, onClick, active }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; active?: boolean }) {
  return (
    <button type="button" onClick={onClick}
      className={cx('flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition active:scale-95',
        active ? 'border-accent bg-accent-soft text-ink' : 'border-line bg-surface text-ink')}>
      {icon}
      {children}
    </button>
  )
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={cx('rounded-xl px-2 py-2', warn ? 'bg-warn/15' : 'bg-surface-2')}>
      <p className={cx('text-lg font-bold tabular-nums', warn && 'text-warn')}>{value}</p>
      <p className="text-[11px] text-muted">{label}</p>
    </div>
  )
}

function DetailsSheet({ f, open, onClose }: { f: Formation; open: boolean; onClose: () => void }) {
  const { teams, prefs } = useData()
  const set = (patch: Partial<Formation>) => patchItem('formations', f.id, patch)
  return (
    <Sheet open={open} onClose={onClose} title="Formation details" footer={<Button variant="primary" className="flex-1" onClick={onClose}>Done</Button>}>
      <Label label="Name">
        <Input value={f.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} />
      </Label>
      <Label label="Strategy category" hint={CATEGORIES[f.category]?.purpose}>
        <Select value={f.category} onChange={(v: FormationCategory) => set({ category: v })}
          options={(Object.keys(CATEGORIES) as FormationCategory[]).map((k) => ({ value: k, label: CATEGORIES[k].label }))} />
      </Label>
      <Label label="Format" hint="Sets which fielding restrictions the board checks.">
        <Select value={f.format} onChange={(v: Format | 'any') => set({ format: v })}
          options={[{ value: 'any', label: 'Any format' }, ...FORMATS.map((x) => ({ value: x.id, label: x.label }))]} />
      </Label>
      <Label label="Team" hint="Link a team to put player names on the markers.">
        <Select value={f.teamId ?? ''} onChange={(v) => set({ teamId: v || undefined, fielders: v === f.teamId ? f.fielders : f.fielders.map((m) => ({ ...m, playerId: undefined })) })}
          options={[{ value: '', label: 'No team' }, ...teams.map((t) => ({ value: t.id, label: t.name }))]} />
      </Label>
      <Label label="Description and plan">
        <TextArea rows={4} value={f.description} maxLength={1000} placeholder="What is this field for? Which bowler, which batter, what line?" onChange={(e) => set({ description: e.target.value })} />
      </Label>
      <Toggle checked={prefs.showRing} onChange={(v) => setPrefs({ showRing: v })} label="Show inner circle" />
      <Label label="Marker text">
        <Select value={prefs.markerText} onChange={(v: 'position' | 'player' | 'number') => setPrefs({ markerText: v })}
          options={[{ value: 'position', label: 'Position code' }, { value: 'player', label: 'Player name' }, { value: 'number', label: 'Jersey number' }]} />
      </Label>
    </Sheet>
  )
}
