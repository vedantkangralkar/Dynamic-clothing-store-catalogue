import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react'
import type { CategoryFeature, FeatureType } from '@/types/db'
import type { FeatureValues } from '@/schemas/feature'
import { featureKey } from '@/lib/slug'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'

const TYPE_LABELS: Record<FeatureType, string> = {
  select: 'Pick one',
  multiselect: 'Pick several',
  text: 'Text',
  number: 'Number',
  boolean: 'Yes / No',
}

const PRESETS: { name: string; type: FeatureType; options: string[] }[] = [
  { name: 'Size', type: 'multiselect', options: ['S', 'M', 'L', 'XL', 'XXL'] },
  { name: 'Color', type: 'multiselect', options: ['Black', 'White', 'Blue', 'Grey', 'Red', 'Green'] },
  { name: 'Fabric', type: 'select', options: ['Cotton', 'Linen', 'Wool', 'Polyester', 'Silk'] },
  { name: 'Fit', type: 'select', options: ['Slim', 'Regular', 'Relaxed'] },
  { name: 'Sleeve', type: 'select', options: ['Long', 'Short', 'Sleeveless'] },
  { name: 'Pattern', type: 'select', options: ['Solid', 'Stripes', 'Checks', 'Printed'] },
]

export const blankFeature = (): FeatureValues => ({
  name: '', key: '', type: 'select', options: [], is_required: false, show_in_filter: true,
})

interface Props {
  value: FeatureValues[]
  onChange: (next: FeatureValues[]) => void
  inherited: { from: string; features: CategoryFeature[] }[]
  errors?: Record<number, { name?: string; options?: string } | undefined>
}

function OptionChips({ options, onChange, error }: { options: string[]; onChange: (o: string[]) => void; error?: string }) {
  const [draft, setDraft] = useState('')
  function commit() {
    const parts = draft.split(',').map((s) => s.trim()).filter(Boolean)
    if (parts.length) onChange([...new Set([...options, ...parts])].slice(0, 40))
    setDraft('')
  }
  return (
    <Field label="Options" error={error} hint="Type an option and press Enter. Separate several with commas.">
      {(id) => (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {options.map((o) => (
              <span key={o} className="inline-flex items-center gap-1 rounded-full bg-stone-200/70 py-0.5 pl-2.5 pr-1 text-xs font-medium">
                {o}
                <button type="button" aria-label={`Remove option ${o}`} onClick={() => onChange(options.filter((x) => x !== o))}
                  className="rounded-full p-0.5 hover:bg-stone-300"><X className="h-3 w-3" /></button>
              </span>
            ))}
          </div>
          <Input
            id={id}
            value={draft}
            maxLength={40}
            placeholder="e.g. Long"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit() } }}
          />
        </div>
      )}
    </Field>
  )
}

export function FeatureBuilder({ value, onChange, inherited, errors = {} }: Props) {
  const update = (i: number, patch: Partial<FeatureValues>) =>
    onChange(value.map((f, idx) => (idx === i ? { ...f, ...patch } : f)))
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= value.length) return
    const next = [...value]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }
  const takenKeys = new Set([...value.map((f) => f.key), ...inherited.flatMap((g) => g.features.map((f) => f.key))])

  return (
    <section className="space-y-4" aria-label="Features">
      <div>
        <h3 className="text-sm font-semibold text-stone-900">Features</h3>
        <p className="text-xs text-stone-500">Details shoppers can filter by, such as sleeve or size. Items in this category fill these in.</p>
      </div>

      {inherited.map((g) => (
        <div key={g.from} className="rounded-xl bg-stone-100 p-3">
          <p className="mb-2 text-xs font-medium text-stone-600">Inherited from {g.from}</p>
          <div className="flex flex-wrap gap-1.5">
            {g.features.map((f) => <Badge key={f.id}>{f.name}</Badge>)}
          </div>
        </div>
      ))}

      <ul className="space-y-3">
        {value.map((f, i) => (
          <li key={f.id ?? `new-${i}`} className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
              <Field label="Feature name" error={errors[i]?.name}>
                {(id) => (
                  <Input
                    id={id}
                    value={f.name}
                    maxLength={60}
                    placeholder="e.g. Sleeve"
                    onChange={(e) => update(i, { name: e.target.value, ...(f.id ? {} : { key: featureKey(e.target.value) }) })}
                  />
                )}
              </Field>
              <Field label="Type">
                {(id) => (
                  <Select id={id} value={f.type} onChange={(e) => update(i, { type: e.target.value as FeatureType })}>
                    {(Object.keys(TYPE_LABELS) as FeatureType[]).map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
                  </Select>
                )}
              </Field>
            </div>

            {(f.type === 'select' || f.type === 'multiselect') && (
              <OptionChips options={f.options} onChange={(options) => update(i, { options })} error={errors[i]?.options} />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" checked={f.is_required} onChange={(e) => update(i, { is_required: e.target.checked })} />
                  Required
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" checked={f.show_in_filter} onChange={(e) => update(i, { show_in_filter: e.target.checked })} />
                  Use as a shop filter
                </label>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" aria-label="Move down" disabled={i === value.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" aria-label={`Remove ${f.name || 'feature'}`} onClick={() => onChange(value.filter((_, idx) => idx !== i))}>
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="space-y-2">
        <p className="text-xs font-medium text-stone-600">Quick add</p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const key = featureKey(p.name)
            return (
              <Button key={p.name} size="sm" variant="secondary" disabled={takenKeys.has(key)}
                onClick={() => onChange([...value, { ...blankFeature(), name: p.name, key, type: p.type, options: p.options }])}>
                <Plus className="h-3.5 w-3.5" /> {p.name}
              </Button>
            )
          })}
          <Button size="sm" variant="ghost" onClick={() => onChange([...value, blankFeature()])}>
            <Plus className="h-3.5 w-3.5" /> Custom feature
          </Button>
        </div>
      </div>
    </section>
  )
}
