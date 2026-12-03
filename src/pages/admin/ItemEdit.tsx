import { EmptyState } from '@/components/ui/EmptyState'
import { Shirt } from 'lucide-react'

/** Session 1 stub (S2-04). */
export default function ItemEdit() {
  return <EmptyState icon={<Shirt className="h-8 w-8" />} title="Item form is coming next" description="The item editor is built in the next session." />
}
