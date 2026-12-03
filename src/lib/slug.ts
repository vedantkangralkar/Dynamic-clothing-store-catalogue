export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/** Stable snake_case key for a feature, e.g. "Sleeve Type" -> "sleeve_type" */
export function featureKey(input: string): string {
  return slugify(input).replace(/-/g, '_').slice(0, 40)
}
