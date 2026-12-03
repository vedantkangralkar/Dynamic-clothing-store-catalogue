import { EmptyState } from '@/components/ui/EmptyState'
import { Settings as Cog } from 'lucide-react'

/** Session 3 stub (S3-02). The store_settings table already exists. */
export default function Settings() {
  return <EmptyState icon={<Cog className="h-8 w-8" />} title="Store settings are coming later" description="Phone, WhatsApp, address and hours are added in a later session." />
}
