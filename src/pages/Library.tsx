import { Bookmark, ChevronRight, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Card, Empty, Input, Page, Section } from '../components/ui'
import { LIB_CATEGORIES, TOPICS } from '../content/library'
import { useData } from '../lib/store'

export default function Library() {
  const { prefs } = useData()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return null
    return TOPICS.filter((t) => [t.title, t.summary, t.purpose, t.when, ...t.examples].join(' ').toLowerCase().includes(s))
  }, [q])
  const saved = TOPICS.filter((t) => prefs.bookmarks.includes(t.id))

  const row = (t: (typeof TOPICS)[number]) => (
    <Card key={t.id} onClick={() => nav(`/library/${t.id}`)} className="flex items-center gap-3 !py-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{t.title}</p>
        <p className="line-clamp-1 text-xs text-muted">{t.summary}</p>
      </div>
      {prefs.bookmarks.includes(t.id) && <Bookmark size={16} className="shrink-0 fill-gold text-gold" />}
      <ChevronRight size={18} className="shrink-0 text-muted" />
    </Card>
  )

  return (
    <Page title="Strategy Library" subtitle={`${TOPICS.length} topics · works offline`}>
      <div className="relative mb-5">
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <Input className="pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tactics, positions, rules…" type="search" />
      </div>
      {results ? (
        results.length ? <div className="space-y-2">{results.map(row)}</div> : <Empty title="No topics match" text="Try a shorter word, like “slip” or “yorker”." />
      ) : (
        <>
          {saved.length > 0 && <Section title="Bookmarked"><div className="space-y-2">{saved.map(row)}</div></Section>}
          {LIB_CATEGORIES.map((c) => {
            const list = TOPICS.filter((t) => t.category === c.id)
            return (
              <Section key={c.id} title={c.title}>
                <p className="-mt-1 mb-2 text-xs text-muted">{c.blurb}</p>
                <div className="space-y-2">{list.map(row)}</div>
              </Section>
            )
          })}
        </>
      )}
    </Page>
  )
}
