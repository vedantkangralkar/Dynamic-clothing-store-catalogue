import { supabase } from '@/lib/supabase'
import type { CategoryFeature } from '@/types/db'
import type { FeatureValues } from '@/schemas/feature'

export async function fetchOwnFeatures(categoryId: string): Promise<CategoryFeature[]> {
  const { data, error } = await supabase
    .from('category_features')
    .select('*')
    .eq('category_id', categoryId)
    .order('sort_order')
  if (error) throw error
  return data as CategoryFeature[]
}

function matches(value: unknown, option?: string): boolean {
  if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) return false
  if (option === undefined) return true
  return Array.isArray(value) ? value.includes(option) : value === option
}

/** Items (in the given leaf categories) that hold a value for `key` (or for one specific `option` of it). */
export async function countFeatureUsage(categoryIds: string[], key: string, option?: string): Promise<number> {
  if (categoryIds.length === 0) return 0
  const { data, error } = await supabase.from('items').select('id, feature_values').in('category_id', categoryIds)
  if (error) throw error
  return (data ?? []).filter((r) => matches((r.feature_values as Record<string, unknown> | null)?.[key], option)).length
}

/** Strip a feature (or just one option of it) from every item in the given categories. */
export async function stripFeatureValues(categoryIds: string[], key: string, option?: string): Promise<void> {
  if (categoryIds.length === 0) return
  const { data, error } = await supabase.from('items').select('id, feature_values').in('category_id', categoryIds)
  if (error) throw error
  for (const row of data ?? []) {
    const fv = { ...(row.feature_values as Record<string, unknown>) }
    const v = fv[key]
    if (!matches(v, option)) continue
    if (option !== undefined && Array.isArray(v)) {
      const rest = v.filter((x) => x !== option)
      if (rest.length) fv[key] = rest
      else delete fv[key]
    } else {
      delete fv[key]
    }
    const { error: e2 } = await supabase.from('items').update({ feature_values: fv }).eq('id', row.id)
    if (e2) throw e2
  }
}

/** Make the stored features of a category match `features` (create, update, delete, reorder). */
export async function syncFeatures(categoryId: string, features: FeatureValues[]): Promise<void> {
  const existing = await fetchOwnFeatures(categoryId)
  const keepIds = new Set(features.map((f) => f.id).filter(Boolean) as string[])
  const toDelete = existing.filter((e) => !keepIds.has(e.id)).map((e) => e.id)
  if (toDelete.length) {
    const { error } = await supabase.from('category_features').delete().in('id', toDelete)
    if (error) throw error
  }
  for (let i = 0; i < features.length; i++) {
    const f = features[i]
    const row = {
      category_id: categoryId,
      name: f.name,
      key: f.key,
      type: f.type,
      options: f.type === 'select' || f.type === 'multiselect' ? f.options : [],
      is_required: f.is_required,
      show_in_filter: f.show_in_filter,
      sort_order: i,
    }
    if (f.id) {
      const { error } = await supabase.from('category_features').update(row).eq('id', f.id)
      if (error) throw error
    } else {
      const { error } = await supabase.from('category_features').insert(row)
      if (error) throw error
    }
  }
}
