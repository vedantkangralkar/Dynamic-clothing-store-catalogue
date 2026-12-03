import { Link } from 'react-router-dom'
import { Plus, Shirt, Tags, FileEdit } from 'lucide-react'
import { useDashboardStats } from '@/hooks/useCategories'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { Badge } from '@/components/ui/Badge'
import { errorMessage } from '@/lib/utils'

export default function Overview() {
  const { data, isLoading, error, refetch } = useDashboardStats()
  const stats = [
    { label: 'Categories', value: data?.categories, icon: Tags },
    { label: 'Items', value: data?.items, icon: Shirt },
    { label: 'Drafts', value: data?.drafts, icon: FileEdit },
  ]
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
        <div className="flex gap-2">
          <Link to="/admin/categories?new=1"><Button variant="secondary"><Plus className="h-4 w-4" /> Create category</Button></Link>
          <Link to="/admin/items/new"><Button><Plus className="h-4 w-4" /> Add item</Button></Link>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          Could not load the numbers: {errorMessage(error)}{' '}
          <button className="font-medium underline" onClick={() => refetch()}>Try again</button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-stone-200 bg-white p-5">
            <Icon className="mb-3 h-5 w-5 text-stone-400" aria-hidden />
            {isLoading ? <Skeleton className="h-9 w-16" /> : <p className="text-3xl font-semibold">{value ?? '–'}</p>}
            <p className="text-sm text-stone-600">{label}</p>
          </div>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Recent items</h2>
        {isLoading ? <Skeleton className="h-32" /> : data && data.recent.length > 0 ? (
          <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {data.recent.map((i) => (
              <li key={i.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span className="font-medium">{i.name}</span>
                <Badge tone={i.status === 'published' ? 'accent' : 'warn'}>{i.status === 'published' ? 'Published' : 'Draft'}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-600">No items yet. Create a category first, then add your first item.</p>
        )}
      </section>
    </div>
  )
}
