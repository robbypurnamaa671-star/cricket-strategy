import { CATEGORIES, formatShort } from '../lib/cricket'
import type { Formation } from '../lib/types'
import { cx, timeAgo } from '../lib/util'
import { CricketField } from './CricketField'
import { Badge } from './ui'

export function FormationThumb({ f, className }: { f: Formation; className?: string }) {
  return (
    <div className={cx('aspect-square overflow-hidden rounded-xl bg-surface-2', className)}>
      <CricketField fielders={f.fielders} hand={f.hand} mini showLabels={false} />
    </div>
  )
}

export function FormationCard({ f, onOpen, onMore }: { f: Formation; onOpen: () => void; onMore?: () => void }) {
  return (
    <div className="relative rounded-2xl border border-line bg-surface p-2">
      <button type="button" onClick={onOpen} className="block w-full text-left active:opacity-80" aria-label={`Open ${f.name}`}>
        <FormationThumb f={f} />
        <div className="px-1 pb-1 pt-2">
          <p className="line-clamp-2 min-h-[2.5em] text-sm font-semibold leading-tight">{f.name}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <Badge tone="accent">{CATEGORIES[f.category]?.label ?? 'Custom'}</Badge>
            <Badge>{formatShort(f.format)}</Badge>
            {f.hand === 'L' && <Badge>LHB</Badge>}
          </div>
          <p className="mt-1 text-[11px] text-muted">{f.builtIn ? 'Example' : `Edited ${timeAgo(f.updatedAt)}`}</p>
        </div>
      </button>
      {onMore && (
        <button type="button" onClick={onMore} aria-label={`More actions for ${f.name}`}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-lg font-bold leading-none text-white">
          ⋯
        </button>
      )}
    </div>
  )
}
