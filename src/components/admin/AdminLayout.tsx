import { useCallback, useEffect } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, LogOut, Settings, Shirt, Tags } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { useIdleLogout } from '@/hooks/useIdleLogout'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

const nav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/items', label: 'Items', icon: Shirt },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

export function AdminLayout() {
  const { signOut, session } = useAuth()
  const navigate = useNavigate()

  // Keep admin pages out of search engines
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => { meta.remove() }
  }, [])

  const logout = useCallback(async () => {
    await signOut()
    navigate('/admin/login', { replace: true })
  }, [signOut, navigate])

  const idleOut = useCallback(async () => {
    toast.message('Signed out after 30 minutes of inactivity.')
    await logout()
  }, [logout])
  useIdleLogout(true, idleOut, 30)

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b border-stone-200 bg-white lg:sticky lg:top-0 lg:h-dvh lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-3 lg:block lg:px-5 lg:py-6">
          <span className="text-base font-semibold tracking-tight">Store admin</span>
          <Button variant="ghost" size="sm" className="lg:hidden" onClick={logout}><LogOut className="h-4 w-4" /> Log out</Button>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3 lg:pb-0">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => cn(
                'flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                isActive ? 'bg-accent-soft text-accent' : 'text-stone-700 hover:bg-stone-100',
              )}>
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="flex items-center justify-end gap-3 border-b border-stone-200 bg-white px-4 py-3 sm:px-8">
          <span className="hidden truncate text-sm text-stone-500 sm:block">{session?.user.email}</span>
          <Button variant="secondary" size="sm" onClick={logout}><LogOut className="h-4 w-4" /> Log out</Button>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8"><Outlet /></main>
      </div>
    </div>
  )
}
