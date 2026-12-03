import { z } from 'zod'
import { featureSchema } from './feature'

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  slug: z
    .string()
    .trim()
    .min(1, 'Slug is required')
    .max(80)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes'),
  parent_id: z.string().uuid().nullable(),
  description: z.string().trim().max(500),
  is_active: z.boolean(),
  features: z.array(featureSchema).max(30).superRefine((list, ctx) => {
    const seen = new Set<string>()
    list.forEach((f, i) => {
      if (seen.has(f.key)) ctx.addIssue({ code: 'custom', path: [i, 'name'], message: 'Two features share the same key' })
      seen.add(f.key)
    })
  }),
})
export type CategoryFormValues = z.infer<typeof categorySchema>
