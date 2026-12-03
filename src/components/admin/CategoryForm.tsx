import { useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { categorySchema, type CategoryFormValues } from '@/schemas/category'
import type { CategoryNode } from '@/types/db'
import { descendantsOf, flattenTree, inheritedFeatures, MAX_DEPTH, saveCategory, subtreeHeight } from '@/services/categories'
import { countFeatureUsage } from '@/services/features'
import { slugify } from '@/lib/slug'
import { errorMessage } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Field, Input, Textarea } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Drawer } from '@/components/ui/Dialog'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FeatureBuilder } from './FeatureBuilder'

interface Props {
  open: boolean
  onClose: () => void
  tree: CategoryNode[]
  editing: CategoryNode | null
  defaultParentId?: string | null
  /** called with the saved category id (used by the item form's inline "+ Create category") */
  onSaved?: (id: string) => void
}

interface Impact { key: string; option?: string; label: string; count: number }

export function CategoryForm(props: Props) {
  // Remount on each open so the form always starts from the right values
  return <Drawer open={props.open} onClose={props.onClose} title={props.editing ? `Edit ${props.editing.name}` : 'New category'}>
    {props.open && <FormBody key={props.editing?.id ?? 'new'} {...props} />}
  </Drawer>
}

function FormBody({ onClose, tree, editing, defaultParentId = null, onSaved }: Props) {
  const qc = useQueryClient()
  const [slugTouched, setSlugTouched] = useState(Boolean(editing))
  const [saving, setSaving] = useState(false)
  const [impacts, setImpacts] = useState<Impact[] | null>(null)
  const [pending, setPending] = useState<CategoryFormValues | null>(null)

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: editing?.name ?? '',
      slug: editing?.slug ?? '',
      parent_id: editing ? editing.parent_id : defaultParentId,
      description: editing?.description ?? '',
      is_active: editing?.is_active ?? true,
      features: (editing?.ownFeatures ?? []).map((f) => ({
        id: f.id, name: f.name, key: f.key, type: f.type, options: f.options,
        is_required: f.is_required, show_in_filter: f.show_in_filter,
      })),
    },
  })
  const { register, control, handleSubmit, setValue, watch, formState: { errors } } = form
  const parentId = watch('parent_id')

  const all = useMemo(() => flattenTree(tree), [tree])
  const excluded = useMemo(() => new Set(editing ? [editing.id, ...descendantsOf(editing).map((d) => d.id)] : []), [editing])
  const height = editing ? subtreeHeight(editing) : 1
  const inherited = useMemo(() => inheritedFeatures(tree, parentId), [tree, parentId])
  const affectedIds = useMemo(
    () => (editing ? [editing.id, ...descendantsOf(editing).map((d) => d.id)] : []),
    [editing],
  )

  async function persist(values: CategoryFormValues, strips: { key: string; option?: string }[] = []) {
    setSaving(true)
    try {
      const id = await saveCategory({ id: editing?.id, values, strips, affectedCategoryIds: affectedIds })
      await Promise.all([qc.invalidateQueries({ queryKey: ['categories'] }), qc.invalidateQueries({ queryKey: ['dashboard'] })])
      toast.success(editing ? 'Category saved' : 'Category created')
      onSaved?.(id)
      onClose()
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function onSubmit(values: CategoryFormValues) {
    const inheritedKeys = new Set(inherited.flatMap((g) => g.features.map((f) => f.key)))
    const clash = values.features.find((f) => inheritedKeys.has(f.key))
    if (clash) {
      toast.error(`"${clash.name}" is already inherited from a parent category. Rename it or remove it.`)
      return
    }
    // Work out what the admin is removing from features that items may already use
    const candidates: { key: string; option?: string; label: string }[] = []
    for (const orig of editing?.ownFeatures ?? []) {
      const next = values.features.find((f) => f.id === orig.id)
      if (!next) candidates.push({ key: orig.key, label: `the feature "${orig.name}"` })
      else if (next.type !== orig.type) candidates.push({ key: orig.key, label: `"${orig.name}" (type changed)` })
      else if (orig.options.length) {
        for (const o of orig.options.filter((x) => !next.options.includes(x))) {
          candidates.push({ key: orig.key, option: o, label: `the option "${o}" of "${orig.name}"` })
        }
      }
    }
    if (candidates.length === 0) return persist(values)
    setSaving(true)
    try {
      const found: Impact[] = []
      for (const c of candidates) {
        const count = await countFeatureUsage(affectedIds, c.key, c.option)
        if (count > 0) found.push({ ...c, count })
      }
      if (found.length === 0) return persist(values)
      setPending(values)
      setImpacts(found)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const featureErrors = Object.fromEntries(
    (Array.isArray(errors.features) ? errors.features : []).map((e, i) => [
      i, e ? { name: e.name?.message ?? e.key?.message, options: e.options?.message } : undefined,
    ]),
  )

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex h-full flex-col">
      <div className="flex-1 space-y-6 p-5">
        <Field label="Name" error={errors.name?.message}>
          {(id) => (
            <Input id={id} maxLength={80} placeholder="e.g. Checks Shirt" {...register('name', {
              onChange: (e) => { if (!slugTouched) setValue('slug', slugify(e.target.value), { shouldValidate: false }) },
            })} />
          )}
        </Field>
        <Field label="Slug" error={errors.slug?.message} hint="Used in the page address, e.g. /c/checks-shirt">
          {(id) => <Input id={id} maxLength={80} {...register('slug', { onChange: () => setSlugTouched(true) })} />}
        </Field>
        <Field label="Parent category" error={errors.parent_id?.message} hint="Leave empty for a top-level category such as Shirt or Pant.">
          {(id) => (
            <Controller
              control={control}
              name="parent_id"
              render={({ field }) => (
                <Select id={id} value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value || null)}>
                  <option value="">None (top level)</option>
                  {all.map((c) => {
                    const blocked = excluded.has(c.id) || c.depth + height > MAX_DEPTH || (c.itemCount > 0 && c.id !== editing?.parent_id)
                    const reason = excluded.has(c.id) ? '' : c.itemCount > 0 ? ' (has items)' : c.depth + height > MAX_DEPTH ? ' (too deep)' : ''
                    return (
                      <option key={c.id} value={c.id} disabled={blocked}>
                        {'\u00A0\u00A0'.repeat(c.depth - 1)}{c.name}{reason}
                      </option>
                    )
                  })}
                </Select>
              )}
            />
          )}
        </Field>
        <Field label="Description" error={errors.description?.message}>
          {(id) => <Textarea id={id} maxLength={500} {...register('description')} />}
        </Field>
        <label className="inline-flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" {...register('is_active')} />
          Show this category on the public site
        </label>

        <Controller
          control={control}
          name="features"
          render={({ field }) => (
            <FeatureBuilder value={field.value} onChange={field.onChange} inherited={inherited} errors={featureErrors} />
          )}
        />
      </div>

      <div className="sticky bottom-0 flex justify-end gap-2 border-t border-stone-200 bg-white p-4">
        <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="submit" loading={saving}>{editing ? 'Save changes' : 'Create category'}</Button>
      </div>

      <ConfirmDialog
        open={impacts !== null}
        title="Remove values from existing items?"
        confirmLabel="Remove and save"
        danger
        onClose={() => { setImpacts(null); setPending(null) }}
        onConfirm={async () => {
          if (pending && impacts) await persist(pending, impacts.map(({ key, option }) => ({ key, option })))
        }}
      >
        <p>Items already use values you are removing. Saving will clear them from those items:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {impacts?.map((i) => (
            <li key={`${i.key}-${i.option ?? ''}`}>{i.count} item{i.count === 1 ? '' : 's'} use {i.label}</li>
          ))}
        </ul>
      </ConfirmDialog>
    </form>
  )
}
