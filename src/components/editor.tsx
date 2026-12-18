import { Copy, MoreVertical, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { duplicate, removeItem } from '../lib/store'
import { toast } from '../lib/toast'
import type { CollectionKey } from '../lib/types'
import { ActionSheet, IconButton, confirmDialog } from './ui'

/** The "more" button on every editor: duplicate, delete and any extra actions. */
export function EditorMenu({
  collection, id, title, path, backTo, extra = [],
}: {
  collection: CollectionKey
  id: string
  title: string
  path: string
  backTo: string
  extra?: { label: string; icon?: ReactNode; danger?: boolean; onClick: () => void }[]
}) {
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  return (
    <>
      <IconButton label="More actions" onClick={() => setOpen(true)}><MoreVertical size={20} /></IconButton>
      <ActionSheet open={open} onClose={() => setOpen(false)} title={title} actions={[
        ...extra,
        { label: 'Duplicate', icon: <Copy size={18} />, onClick: () => { const nid = duplicate(collection, id); toast('Duplicated'); if (nid) nav(`${path}/${nid}`, { replace: true }) } },
        {
          label: 'Delete', icon: <Trash2 size={18} />, danger: true, onClick: async () => {
            if (await confirmDialog({ title: `Delete \u201c${title}\u201d?`, text: 'This cannot be undone.', confirm: 'Delete', danger: true })) {
              removeItem(collection, id)
              toast('Deleted')
              nav(backTo, { replace: true })
            }
          },
        },
      ]} />
    </>
  )
}

export function Saved() {
  return <span className="text-xs text-muted">Saved automatically</span>
}
