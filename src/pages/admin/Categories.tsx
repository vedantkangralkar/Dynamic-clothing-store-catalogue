import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useCategoryTree } from '@/hooks/useCategories'
import { deleteCategory, moveCategory, setCategoryActive } from '@/services/categories'
import type { CategoryNode } from '@/types/db'
import { CategoryForm } from '@/components/admin/CategoryForm'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { errorMessage } from '@/lib/utils'

export default function Categories() {
  const qc = useQueryClient()
  const { data: tree, isLoading, error, refetch } = useCategoryTree()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState<CategoryNode | null>(null)
  const [parentForNew, setParentForNew] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(params.get('new') === '1')
  const [toDelete, setToDelete] = useState<CategoryNode | null>(null)

  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ['categories'] }), qc.invalidateQueries({ queryKey: ['dashboard'] })])

  function openNew(parentId: string | null = null) {
    setEditing(null); setParentForNew(parentId); setFormOpen(true)
  }
  function openEdit(n: CategoryNode) {
    setEditing(n); setFormOpen(true)
  }
  function closeForm() {
    setFormOpen(false)
    if (params.has('new')) { params.delete('new'); setParams(params, { replace: true }) }
  }
  async function act(fn: () => Promise<void>, okMsg?: string) {
    try { await fn(); await refresh(); if (okMsg) toast.success(okMsg) } catch (e) { toast.error(errorMessage(e)) }
  }

  function renderRows(nodes: CategoryNode[]) {
    return nodes.map((n, idx) => (
      <li key={n.id}>
        <div className="flex flex-wrap items-center gap-3 border-b border-stone-100 px-4 py-3" style={{ paddingLeft: `${1 + (n.depth - 1) * 1.75}rem` }}>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{n.name}</p>
            <p className="text-xs text-stone-500">
              {n.itemCount} item{n.itemCount === 1 ? '' : 's'} · {n.ownFeatures.length} feature{n.ownFeatures.length === 1 ? '' : 's'}
              {n.children.length > 0 && ` · ${n.children.length} subcategor${n.children.length === 1 ? 'y' : 'ies'}`}
            </p>
          </div>
          {!n.is_active && <Badge tone="warn">Hidden</Badge>}
          <div className="flex items-center gap-0.5">
            <Button variant="ghost" size="sm" aria-label={`Move ${n.name} up`} disabled={idx === 0} onClick={() => act(() => moveCategory(nodes, n.id, -1))}><ArrowUp className="h-4 w-4" /></Button>
            <Button variant="ghost" size="sm" aria-label={`Move ${n.name} down`} disabled={idx === nodes.length - 1} onClick={() => act(() => moveCategory(nodes, n.id, 1))}><ArrowDown className="h-4 w-4" /></Button>
            <Button variant="ghost" size="sm" aria-label={n.is_active ? `Hide ${n.name}` : `Show ${n.name}`} onClick={() => act(() => setCategoryActive(n.id, !n.is_active))}>
              {n.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </Button>
            {n.depth < 3 && n.itemCount === 0 && (
              <Button variant="ghost" size="sm" aria-label={`Add subcategory to ${n.name}`} onClick={() => openNew(n.id)}><Plus className="h-4 w-4" /></Button>
            )}
            <Button variant="ghost" size="sm" aria-label={`Edit ${n.name}`} onClick={() => openEdit(n)}><Pencil className="h-4 w-4" /></Button>
            <Button variant="ghost" size="sm" aria-label={`Delete ${n.name}`} onClick={() => setToDelete(n)}><Trash2 className="h-4 w-4 text-red-600" /></Button>
          </div>
        </div>
        {n.children.length > 0 && <ul>{renderRows(n.children)}</ul>}
      </li>
    ))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Categories</h1>
          <p className="text-sm text-stone-600">Group items and decide which details each group has. Items go in the lowest level.</p>
        </div>
        <Button onClick={() => openNew()}><Plus className="h-4 w-4" /> Create category</Button>
      </div>

      {isLoading && <div className="space-y-2"><Skeleton className="h-14" /><Skeleton className="h-14" /><Skeleton className="h-14" /></div>}
      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          Could not load categories: {errorMessage(error)}{' '}
          <button className="font-medium underline" onClick={() => refetch()}>Try again</button>
        </div>
      )}
      {tree && tree.length === 0 && (
        <EmptyState
          icon={<Tags className="h-8 w-8" />}
          title="No categories yet"
          description="Create a category such as Shirt or Pant. Every item must belong to one."
          action={<Button onClick={() => openNew()}><Plus className="h-4 w-4" /> Create category</Button>}
        />
      )}
      {tree && tree.length > 0 && <ul className="overflow-hidden rounded-2xl border border-stone-200 bg-white">{renderRows(tree)}</ul>}

      <CategoryForm open={formOpen} onClose={closeForm} tree={tree ?? []} editing={editing} defaultParentId={parentForNew} />

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete ${toDelete?.name ?? 'category'}?`}
        confirmLabel="Delete category"
        danger
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return
          await deleteCategory(toDelete)
          await refresh()
          toast.success('Category deleted')
        }}
      >
        {toDelete && toDelete.children.length + toDelete.itemCount > 0
          ? <p>This category cannot be deleted yet. Move or delete its {toDelete.children.length > 0 ? `${toDelete.children.length} subcategories` : `${toDelete.itemCount} items`} first.</p>
          : <p>This also deletes the category's features. This cannot be undone.</p>}
      </ConfirmDialog>
    </div>
  )
}
