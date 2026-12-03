export type FeatureType = 'select' | 'multiselect' | 'text' | 'number' | 'boolean'

export interface Category {
  id: string
  parent_id: string | null
  name: string
  slug: string
  description: string | null
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CategoryFeature {
  id: string
  category_id: string
  name: string
  key: string
  type: FeatureType
  options: string[]
  is_required: boolean
  show_in_filter: boolean
  sort_order: number
}

export interface Item {
  id: string
  category_id: string
  name: string
  slug: string
  description: string | null
  price: number | null
  currency: string
  feature_values: Record<string, unknown>
  status: 'draft' | 'published'
  is_featured: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface ItemImage {
  id: string
  item_id: string
  path: string
  alt: string | null
  sort_order: number
  is_primary: boolean
}

export interface StoreSettings {
  id: boolean
  store_name: string
  phone: string | null
  whatsapp: string | null
  address: string | null
  maps_url: string | null
  opening_hours: string | null
}

/** Category plus computed fields used by the admin tree */
export interface CategoryNode extends Category {
  depth: number
  children: CategoryNode[]
  itemCount: number
  ownFeatures: CategoryFeature[]
}
