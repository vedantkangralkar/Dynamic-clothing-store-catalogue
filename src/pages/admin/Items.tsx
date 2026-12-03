import { Link } from 'react-router-dom'
import { Plus, Shirt, Tags } from 'lucide-react'
import { useCategoryTree } from '@/hooks/useCategories'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'

/** Session 1 stub: the real items table and form arrive in Session 2 (S2-02 to S2-06). */
export default function Items() {
  const { data: tree, isLoading } = useCategoryTree()
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Items</h1>
      {isLoading ? <Skeleton className="h-48" /> : tree && tree.length === 0 ? (
        <EmptyState
          icon={<Tags className="h-8 w-8" />}
          title="Create a category first"
          description="Every item must belong to a category, so there is nothing to add items to yet."
          action={<Link to="/admin/categories?new=1"><Button><Plus className="h-4 w-4" /> Create category</Button></Link>}
        />
      ) : (
        <EmptyState icon={<Shirt className="h-8 w-8" />} title="Item management is coming next" description="Adding items with images is built in the next session." />
      )}
    </div>
  )
}
