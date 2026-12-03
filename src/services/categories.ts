import { supabase } from '@/lib/supabase'
import type { Category, CategoryFeature, CategoryNode } from '@/types/db'
import type { CategoryFormValues } from '@/schemas/category'
import { stripFeatureValues, syncFeatures } from './features'

export const MAX_DEPTH = 3

export function friendlyDbError(err: unknown): Error {
  const e = err as { code?: string; message?: string }
  if (e?.code === '23505') return new Error('That slug is already in use. Choose a different name or slug.')
  if (e?.code === '23503') return new Error('This is still in use. Move or delete what depends on it first.')
  if (e?.code === '42501') return new Error('You do not have permission to do that.')
  return new Error(e?.message ?? 'Something went wrong. Please try again.')
}

export async function fetchCategoryTree(): Promise<CategoryNode[]> {
  const [cats, feats, items] = await Promise.all([
    supabase.from('categories').select('*').order('sort_order').order('name'),
    supabase.from('category_features').select('*').order('sort_order'),
    supabase.from('items').select('category_id'),
  ])
  if (cats.error) throw cats.error
  if (feats.error) throw feats.error
  if (items.error) throw items.error

  const counts = new Map<string, number>()
  for (const r of items.data ?? []) counts.set(r.category_id, (counts.get(r.category_id) ?? 0) + 1)
  const featsBy = new Map<string, CategoryFeature[]>()
  for (const f of (feats.data ?? []) as CategoryFeature[]) {
    featsBy.set(f.category_id, [...(featsBy.get(f.category_id) ?? []), f])
  }
  const nodes = new Map<string, CategoryNode>()
  for (const c of (cats.data ?? []) as Category[]) {
    nodes.set(c.id, { ...c, depth: 1, children: [], itemCount: counts.get(c.id) ?? 0, ownFeatures: featsBy.get(c.id) ?? [] })
  }
  const roots: CategoryNode[] = []
  for (const n of nodes.values()) {
    const parent = n.parent_id ? nodes.get(n.parent_id) : undefined
    if (parent) parent.children.push(n)
    else roots.push(n)
  }
  const setDepth = (list: CategoryNode[], d: number) => list.forEach((n) => { n.depth = d; setDepth(n.children, d + 1) })
  setDepth(roots, 1)
  return roots
}

export function flattenTree(tree: CategoryNode[]): CategoryNode[] {
  return tree.flatMap((n) => [n, ...flattenTree(n.children)])
}

export function descendantsOf(node: CategoryNode): CategoryNode[] {
  return node.children.flatMap((c) => [c, ...descendantsOf(c)])
}

export function subtreeHeight(node: CategoryNode): number {
  return 1 + Math.max(0, ...node.children.map(subtreeHeight))
}

/** Features inherited from ancestors (outermost first). */
export function inheritedFeatures(tree: CategoryNode[], parentId: string | null): { from: string; features: CategoryFeature[] }[] {
  const byId = new Map(flattenTree(tree).map((n) => [n.id, n]))
  const chain: CategoryNode[] = []
  let cur = parentId ? byId.get(parentId) : undefined
  while (cur) {
    chain.unshift(cur)
    cur = cur.parent_id ? byId.get(cur.parent_id) : undefined
  }
  return chain.filter((n) => n.ownFeatures.length).map((n) => ({ from: n.name, features: n.ownFeatures }))
}

export interface SaveCategoryArgs {
  id?: string
  values: CategoryFormValues
  /** values the admin confirmed removing, to strip from items first */
  strips?: { key: string; option?: string }[]
  affectedCategoryIds?: string[]
}

export async function saveCategory({ id, values, strips = [], affectedCategoryIds = [] }: SaveCategoryArgs): Promise<string> {
  const payload = {
    name: values.name,
    slug: values.slug,
    parent_id: values.parent_id,
    description: values.description || null,
    is_active: values.is_active,
  }
  let categoryId = id
  if (id) {
    const { error } = await supabase.from('categories').update(payload).eq('id', id)
    if (error) throw friendlyDbError(error)
  } else {
    const { data: siblings } = await supabase.from('categories').select('sort_order').order('sort_order', { ascending: false }).limit(1)
    const next = ((siblings?.[0]?.sort_order as number | undefined) ?? 0) + 1
    const { data, error } = await supabase.from('categories').insert({ ...payload, sort_order: next }).select('id').single()
    if (error) throw friendlyDbError(error)
    categoryId = data.id as string
  }
  try {
    for (const s of strips) await stripFeatureValues(affectedCategoryIds, s.key, s.option)
    await syncFeatures(categoryId as string, values.features)
  } catch (err) {
    throw friendlyDbError(err)
  }
  return categoryId as string
}

export async function deleteCategory(node: CategoryNode): Promise<void> {
  if (node.children.length > 0) {
    throw new Error(`Move or delete the ${node.children.length} subcategor${node.children.length === 1 ? 'y' : 'ies'} first.`)
  }
  if (node.itemCount > 0) {
    throw new Error(`Move or delete the ${node.itemCount} item${node.itemCount === 1 ? '' : 's'} first.`)
  }
  const { error } = await supabase.from('categories').delete().eq('id', node.id)
  if (error) throw friendlyDbError(error)
}

export async function setCategoryActive(id: string, is_active: boolean): Promise<void> {
  const { error } = await supabase.from('categories').update({ is_active }).eq('id', id)
  if (error) throw friendlyDbError(error)
}

/** Swap position with the neighbouring sibling. */
export async function moveCategory(siblings: CategoryNode[], id: string, dir: -1 | 1): Promise<void> {
  const i = siblings.findIndex((s) => s.id === id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= siblings.length) return
  const order = siblings.map((s) => s.id)
  ;[order[i], order[j]] = [order[j], order[i]]
  for (let k = 0; k < order.length; k++) {
    const { error } = await supabase.from('categories').update({ sort_order: k + 1 }).eq('id', order[k])
    if (error) throw friendlyDbError(error)
  }
}

export async function fetchDashboardStats() {
  const [c, i, d, recent] = await Promise.all([
    supabase.from('categories').select('id', { count: 'exact', head: true }),
    supabase.from('items').select('id', { count: 'exact', head: true }),
    supabase.from('items').select('id', { count: 'exact', head: true }).eq('status', 'draft'),
    supabase.from('items').select('id, name, status, created_at').order('created_at', { ascending: false }).limit(5),
  ])
  for (const r of [c, i, d, recent]) if (r.error) throw r.error
  return {
    categories: c.count ?? 0,
    items: i.count ?? 0,
    drafts: d.count ?? 0,
    recent: (recent.data ?? []) as { id: string; name: string; status: string; created_at: string }[],
  }
}
