import { z } from 'zod'

export const featureSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().trim().min(1, 'Feature name is required').max(60),
    key: z.string().regex(/^[a-z0-9_]+$/, 'Key can only use a-z, 0-9 and _').max(40),
    type: z.enum(['select', 'multiselect', 'text', 'number', 'boolean']),
    options: z.array(z.string().trim().min(1).max(40)).max(40),
    is_required: z.boolean(),
    show_in_filter: z.boolean(),
  })
  .superRefine((f, ctx) => {
    if ((f.type === 'select' || f.type === 'multiselect') && f.options.length < 1) {
      ctx.addIssue({ code: 'custom', path: ['options'], message: 'Add at least one option' })
    }
  })
export type FeatureValues = z.infer<typeof featureSchema>
