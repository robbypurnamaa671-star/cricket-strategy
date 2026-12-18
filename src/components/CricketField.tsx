import { memo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import {
  BOUNDARY_R, BOWLER_Y, CENTER, MAX_R, PITCH_HALF_W, POPPING_Y, RING_R, STRIKER_Y, positionByKey, positionXY,
} from '../lib/field'
import type { Fielder, Hand, Player } from '../lib/types'

const S = 1000 // svg units per normalised unit

export interface FieldProps {
  fielders: Fielder[]
  hand: Hand
  players?: Map<string, Player>
  showLabels?: boolean
  showRing?: boolean
  markerText?: 'position' | 'player' | 'number'
  selectedId?: string | null
  warnIds?: Set<string>
  onSelect?: (id: string | null) => void
  onDragEnd?: (id: string, x: number, y: number) => void
  zoom?: boolean
  mini?: boolean
  highlightKey?: string // library: show one named position
  className?: string
}

function shortCode(f: Fielder, i: number) {
  if (f.kind === 'keeper') return 'WK'
  if (f.kind === 'bowler') return 'B'
  const match = POSITION_SHORT.get(f.label)
  return match ?? String(i + 1)
}
const POSITION_SHORT = new Map<string, string>()
for (const k of ['slip1', 'slip2', 'slip3', 'gully', 'legslip', 'leggully', 'sillypoint', 'shortleg', 'point', 'backpoint', 'cover', 'extracover', 'midoff', 'midon', 'midwicket', 'squareleg', 'shortfine', 'thirdman', 'fineleg', 'longleg', 'deepbackpoint', 'deeppoint', 'deepcover', 'deepextracover', 'longoff', 'longon', 'cowcorner', 'deepmidwicket', 'deepsquareleg']) {
  const p = positionByKey(k)!
  POSITION_SHORT.set(p.name, p.short)
}

function clampToRope(x: number, y: number) {
  const dx = x - CENTER
  const dy = y - CENTER
  const r = Math.hypot(dx, dy)
  if (r <= MAX_R) return { x, y }
  return { x: CENTER + (dx / r) * MAX_R, y: CENTER + (dy / r) * MAX_R }
}

const ringPath = (() => {
  const r = RING_R * S
  const l = (CENTER - RING_R) * S
  const rr = (CENTER + RING_R) * S
  const t = STRIKER_Y * S
  const b = BOWLER_Y * S
  return `M ${l} ${t} A ${r} ${r} 0 0 1 ${rr} ${t} L ${rr} ${b} A ${r} ${r} 0 0 1 ${l} ${b} Z`
})()

function GroundArt({ hand, showRing, mini }: { hand: Hand; showRing: boolean; mini?: boolean }) {
  const pw = PITCH_HALF_W * S
  const offLeft = hand === 'R'
  return (
    <g>
      <defs>
        <pattern id="mow" width="1000" height="80" patternUnits="userSpaceOnUse">
          <rect width="1000" height="40" fill="var(--grass-1)" />
          <rect y="40" width="1000" height="40" fill="var(--grass-2)" />
        </pattern>
        <radialGradient id="vignette" cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.22" />
        </radialGradient>
      </defs>
      <circle cx={500} cy={500} r={498} fill="url(#mow)" />
      <circle cx={500} cy={500} r={498} fill="url(#vignette)" />
      <circle cx={500} cy={500} r={BOUNDARY_R * S} fill="none" stroke="#fff" strokeOpacity={0.85} strokeWidth={mini ? 6 : 4} />
      {showRing && (
        <path d={ringPath} fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={mini ? 5 : 3} strokeDasharray={mini ? '14 12' : '10 10'} />
      )}
      {/* pitch */}
      <rect x={500 - pw} y={(STRIKER_Y - 0.016) * S} width={pw * 2} height={(BOWLER_Y - STRIKER_Y + 0.032) * S} rx={3} fill="#cdb27a" />
      {!mini && (
        <g stroke="#fff" strokeWidth={1.6} strokeOpacity={0.9}>
          {/* popping and bowling creases */}
          <line x1={500 - pw - 10} x2={500 + pw + 10} y1={POPPING_Y * S} y2={POPPING_Y * S} />
          <line x1={500 - pw - 10} x2={500 + pw + 10} y1={(BOWLER_Y - 0.012) * S} y2={(BOWLER_Y - 0.012) * S} />
          <line x1={500 - pw} x2={500 + pw} y1={STRIKER_Y * S} y2={STRIKER_Y * S} />
          <line x1={500 - pw} x2={500 + pw} y1={BOWLER_Y * S} y2={BOWLER_Y * S} />
        </g>
      )}
      <rect x={494} y={STRIKER_Y * S - 2} width={12} height={4} fill="#5b3a1a" />
      <rect x={494} y={BOWLER_Y * S - 2} width={12} height={4} fill="#5b3a1a" />
      {/* striker */}
      <circle cx={offLeft ? 509 : 491} cy={(POPPING_Y + 0.004) * S} r={mini ? 9 : 7} fill="#f8fafc" stroke="#0f172a" strokeWidth={2} />
      {!mini && (
        <g fontSize={22} fontWeight={700} fill="currentColor" className="text-muted" letterSpacing={2}>
          <text x={24} y={40}>{offLeft ? 'OFF SIDE' : 'LEG SIDE'}</text>
          <text x={976} y={40} textAnchor="end">{offLeft ? 'LEG SIDE' : 'OFF SIDE'}</text>
          <text x={24} y={980} fontWeight={500} letterSpacing={0} fontSize={20}>{hand === 'R' ? 'Right-handed batter' : 'Left-handed batter'}</text>
          <text x={976} y={980} textAnchor="end" fontWeight={500} letterSpacing={0} fontSize={20}>Bowler&apos;s end ↓</text>
        </g>
      )}
    </g>
  )
}

export const CricketField = memo(function CricketField({
  fielders, hand, players, showLabels = true, showRing = true, markerText = 'position', selectedId, warnIds,
  onSelect, onDragEnd, zoom, mini, highlightKey, className,
}: FieldProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; moved: boolean; pid: number; sx: number; sy: number } | null>(null)
  const interactive = !!onDragEnd

  const toNorm = (clientX: number, clientY: number) => {
    const svg = svgRef.current!
    const m = svg.getScreenCTM()
    if (!m) return { x: 0.5, y: 0.5 }
    const pt = new DOMPoint(clientX, clientY).matrixTransform(m.inverse())
    return { x: pt.x / S, y: pt.y / S }
  }

  // Hit-testing picks the nearest marker to the finger, so crowded areas such as the
  // slip cordon stay usable even though each marker has a generous touch radius.
  const onDown = (e: RPointerEvent) => {
    if (!interactive) return
    const n = toNorm(e.clientX, e.clientY)
    const reach = (zoom ? 0.03 : 0.048)
    let best: Fielder | undefined
    let bestD = Infinity
    for (const f of fielders) {
      const d = Math.hypot(f.x - n.x, f.y - n.y)
      if (d < bestD) {
        bestD = d
        best = f
      }
    }
    if (!best || bestD > reach) {
      onSelect?.(null)
      return
    }
    e.preventDefault()
    svgRef.current?.setPointerCapture(e.pointerId)
    setDrag({ id: best.id, x: best.x, y: best.y, moved: false, pid: e.pointerId, sx: e.clientX, sy: e.clientY })
    onSelect?.(best.id)
  }

  const onMove = (e: RPointerEvent) => {
    if (!drag || e.pointerId !== drag.pid) return
    const moved = drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6
    if (!moved) return
    const n = toNorm(e.clientX, e.clientY)
    const p = clampToRope(n.x, n.y)
    setDrag({ ...drag, ...p, moved })
  }

  const onUp = (e: RPointerEvent) => {
    if (!drag || e.pointerId !== drag.pid) return
    svgRef.current?.releasePointerCapture?.(e.pointerId)
    if (drag.moved) onDragEnd?.(drag.id, drag.x, drag.y)
    setDrag(null)
  }

  const vb = zoom ? '230 150 540 540' : '0 0 1000 1000'
  const r = mini ? 30 : zoom ? 17 : 24
  const fs = mini ? 0 : zoom ? 15 : 22
  const labelFs = zoom ? 14 : 21

  const hl = highlightKey ? positionByKey(highlightKey) : undefined
  const hlXY = hl ? positionXY(hl, hand) : undefined

  return (
    <svg
      ref={svgRef}
      viewBox={vb}
      className={(interactive ? 'field-svg ' : '') + (className ?? '')}
      role={interactive ? 'application' : 'img'}
      aria-label="Cricket field"
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerDown={onDown}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <GroundArt hand={hand} showRing={showRing} mini={mini} />
      {hlXY && (
        <g>
          <circle cx={hlXY.x * S} cy={hlXY.y * S} r={46} fill="#f2b33d" fillOpacity={0.25} stroke="#f2b33d" strokeWidth={4} />
          <circle cx={hlXY.x * S} cy={hlXY.y * S} r={20} fill="#f2b33d" stroke="#fff" strokeWidth={4} />
        </g>
      )}
      {fielders.map((f, i) => {
        const isDrag = drag?.id === f.id
        const x = (isDrag ? drag.x : f.x) * S
        const y = (isDrag ? drag.y : f.y) * S
        const selected = selectedId === f.id
        const player = f.playerId ? players?.get(f.playerId) : undefined
        const fill = f.kind === 'keeper' ? '#f2b33d' : f.kind === 'bowler' ? '#38bdf8' : '#f8fafc'
        const inner =
          markerText === 'number' && player?.jersey ? player.jersey
            : markerText === 'player' && player ? player.name.split(/\s+/)[0].slice(0, 3).toUpperCase()
              : shortCode(f, i)
        const label = markerText === 'player' && player ? player.name : f.label
        const warn = warnIds?.has(f.id)
        // In the full view the close catchers are too tight for names; codes (1S, GUL) remain and Close-in shows names.
        const crowded = !zoom && Math.hypot(f.x - CENTER, f.y - STRIKER_Y) < 0.14 && f.y < STRIKER_Y + 0.06
        return (
          <g
            key={f.id}
            transform={`translate(${x} ${y})`}
            className={interactive ? 'marker' : undefined}
            data-fielder={f.id}
            aria-label={label}
          >
            {selected && <circle r={r + 10} fill="none" stroke="#f2b33d" strokeWidth={4} />}
            <circle r={r} fill={fill} stroke={warn ? '#f59e0b' : '#0b1a14'} strokeWidth={warn ? 6 : 3} opacity={isDrag ? 0.9 : 1} />
            {!mini && (
              <text y={fs * 0.36} textAnchor="middle" fontSize={inner.length > 2 ? fs * 0.78 : fs} fontWeight={700} fill="#0b1a14" style={{ pointerEvents: 'none' }}>
                {inner}
              </text>
            )}
            {!mini && showLabels && !crowded && (f.kind === 'fielder' || (markerText === 'player' && player)) && (
              <text y={f.y > 0.85 ? -(r + 8) : r + labelFs + 2} x={f.x > 0.8 ? r : f.x < 0.2 ? -r : 0} textAnchor={f.x > 0.8 ? 'end' : f.x < 0.2 ? 'start' : 'middle'} fontSize={labelFs} fontWeight={600} fill="#fff" stroke="#0b1a14" strokeWidth={5} paintOrder="stroke" style={{ pointerEvents: 'none' }}>
                {label}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
})
