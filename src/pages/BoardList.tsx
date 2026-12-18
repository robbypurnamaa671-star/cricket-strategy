import { Copy, Info, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { FormationCard } from '../components/FormationCard'
import { ActionSheet, Button, Card, Chip, Empty, Input, Label, Page, Select, Sheet, confirmDialog } from '../components/ui'
import { createFormation } from '../lib/actions'
import { CATEGORIES, FORMATS } from '../lib/cricket'
import { duplicate, removeItem, useData } from '../lib/store'
import { toast } from '../lib/toast'
import type { FormationCategory, Format } from '../lib/types'

const CAT_KEYS = Object.keys(CATEGORIES) as FormationCategory[]

export function NewFormationSheet({ open, onClose, initialCategory }: { open: boolean; onClose: () => void; initialCategory?: FormationCategory }) {
  const { formations, prefs } = useData()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [category, setCategory] = useState<FormationCategory>(initialCategory ?? 'custom')
  const [format, setFormat] = useState<Format | 'any'>(prefs.defaultFormat)
  const [from, setFrom] = useState('')
  const create = () => {
    const id = createFormation({ name: name || `${CATEGORIES[category].label} field`, category, format, fromId: from || undefined })
    onClose()
    setName('')
    nav(`/board/${id}`)
  }
  return (
    <Sheet open={open} onClose={onClose} title="New fielding formation"
      footer={<Button variant="primary" className="flex-1" onClick={create}>Create and open board</Button>}>
      <Label label="Name">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Powerplay vs left-hander" />
      </Label>
      <Label label="Strategy category" hint={CATEGORIES[category].purpose}>
        <Select value={category} onChange={setCategory} options={CAT_KEYS.map((k) => ({ value: k, label: CATEGORIES[k].label }))} />
      </Label>
      <Label label="Format">
        <Select value={format} onChange={setFormat} options={[{ value: 'any', label: 'Any format' }, ...FORMATS.map((f) => ({ value: f.id, label: f.label }))]} />
      </Label>
      <Label label="Start from">
        <Select value={from} onChange={setFrom} options={[{ value: '', label: 'Standard default field' }, ...formations.map((f) => ({ value: f.id, label: f.name }))]} />
      </Label>
    </Sheet>
  )
}

export default function BoardList() {
  const { formations } = useData()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const cat = (params.get('cat') as FormationCategory | null) ?? null
  const [newOpen, setNewOpen] = useState(params.get('new') === '1')
  const [menu, setMenu] = useState<string | null>(null)

  const list = useMemo(() => formations.filter((f) => !cat || f.category === cat), [formations, cat])
  const menuItem = formations.find((f) => f.id === menu)

  return (
    <Page title="Tactics Board" subtitle={`${formations.length} saved formations`}
      actions={<Button variant="primary" size="sm" icon={<Plus size={18} />} onClick={() => setNewOpen(true)}>New</Button>}>
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
        <Chip active={!cat} onClick={() => setParams({})}>All</Chip>
        {CAT_KEYS.map((k) => (
          <Chip key={k} active={cat === k} onClick={() => setParams({ cat: k })}>
            {CATEGORIES[k].label}
          </Chip>
        ))}
      </div>

      {cat && (
        <Card className="mb-4 flex gap-3 bg-accent-soft/40">
          <Info size={18} className="mt-0.5 shrink-0 text-accent" />
          <div>
            <p className="text-sm font-semibold">{CATEGORIES[cat].label} field</p>
            <p className="mt-1 text-sm text-muted">{CATEGORIES[cat].purpose}</p>
          </div>
        </Card>
      )}

      {list.length === 0 ? (
        <Empty title="No formations here yet" text="Create one and drag the fielders into place."
          action={<Button variant="primary" icon={<Plus size={18} />} onClick={() => setNewOpen(true)}>New formation</Button>} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {list.map((f) => (
            <FormationCard key={f.id} f={f} onOpen={() => nav(`/board/${f.id}`)} onMore={() => setMenu(f.id)} />
          ))}
        </div>
      )}

      <p className="mt-6 text-xs text-muted">
        Example formations are planning templates. Whether a field is legal depends on the format, the over and your competition&apos;s
        playing conditions; the board warns you about the common restrictions.
      </p>

      <NewFormationSheet open={newOpen} onClose={() => setNewOpen(false)} initialCategory={cat ?? undefined} />
      <ActionSheet
        open={!!menu}
        onClose={() => setMenu(null)}
        title={menuItem?.name}
        actions={[
          {
            label: 'Duplicate', icon: <Copy size={18} />, onClick: () => {
              const id = duplicate('formations', menu!)
              toast('Formation duplicated')
              if (id) nav(`/board/${id}`)
            },
          },
          {
            label: 'Delete', icon: <Trash2 size={18} />, danger: true, onClick: async () => {
              const id = menu!
              if (await confirmDialog({ title: 'Delete formation?', text: 'It will also be removed from match plans and scenarios that use it.', confirm: 'Delete', danger: true })) {
                removeItem('formations', id)
                toast('Formation deleted')
              }
            },
          },
        ]}
      />
    </Page>
  )
}
