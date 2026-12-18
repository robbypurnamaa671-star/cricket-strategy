import { ZONES } from '../lib/cricket'
import type { Hand, Zone } from '../lib/types'

// Wagon-wheel style picker. Angles run clockwise from "behind the batter" (up),
// with the bowler at the bottom, matching the tactics board.
const RHB_ANGLES: Record<Zone, number> = {
  'fine-leg': 0, 'square-leg': 45, 'mid-wicket': 90, 'long-on': 135, 'long-off': 180, cover: 225, point: 270, 'third-man': 315,
}

function wedge(a0: number, a1: number, r: number) {
  const p = (a: number) => {
    const rad = ((a - 90) * Math.PI) / 180
    return `${100 + r * Math.cos(rad)} ${100 + r * Math.sin(rad)}`
  }
  return `M 100 100 L ${p(a0)} A ${r} ${r} 0 0 1 ${p(a1)} Z`
}

export function ZonePicker({ value, onChange, hand, readOnly }: { value: Zone[]; onChange?: (z: Zone[]) => void; hand: Hand; readOnly?: boolean }) {
  return (
    <svg viewBox="0 0 200 200" className="mx-auto block w-full max-w-[260px]" role="group" aria-label="Preferred scoring areas">
      <circle cx={100} cy={100} r={96} fill="var(--grass-1)" />
      {ZONES.map((z) => {
        let a0 = RHB_ANGLES[z.id]
        if (hand === 'L') a0 = (360 - a0 - 45 + 360) % 360
        const on = value.includes(z.id)
        const mid = ((a0 + 22.5 - 90) * Math.PI) / 180
        return (
          <g key={z.id}
            role={readOnly ? undefined : 'checkbox'}
            aria-checked={readOnly ? undefined : on}
            aria-label={z.label}
            style={{ cursor: readOnly ? 'default' : 'pointer' }}
            onClick={() => !readOnly && onChange?.(on ? value.filter((v) => v !== z.id) : [...value, z.id])}>
            <path d={wedge(a0, a0 + 45, 96)} fill={on ? '#f2b33d' : 'transparent'} fillOpacity={on ? 0.75 : 0} stroke="#fff" strokeOpacity={0.5} strokeWidth={1} />
            <text x={100 + 64 * Math.cos(mid)} y={100 + 64 * Math.sin(mid) + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill="#fff" stroke="#0b1a14" strokeWidth={2.5} paintOrder="stroke" style={{ pointerEvents: 'none' }}>
              {z.label}
            </text>
          </g>
        )
      })}
      <rect x={96} y={88} width={8} height={30} rx={1} fill="#cdb27a" />
      <circle cx={100} cy={92} r={4} fill="#fff" stroke="#0b1a14" />
    </svg>
  )
}
