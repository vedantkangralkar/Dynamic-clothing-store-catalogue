import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Skeleton } from '@/components/ui/Skeleton'

/** UX guard only. Real protection is Row Level Security + is_admin() in the database. */
export function RequireAdmin() {
  const { session, isAdmin, loading } = useAuth()
  const location = useLocation()
  if (loading) {
    return <div className="mx-auto max-w-md space-y-3 p-10"><Skeleton className="h-8" /><Skeleton className="h-40" /></div>
  }
  if (!session || !isAdmin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}
