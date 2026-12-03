import { Link, NavLink, Outlet } from 'react-router-dom'

export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="text-lg font-semibold tracking-tight">Clothing Store</Link>
          <nav aria-label="Main" className="flex gap-5 text-sm font-medium">
            <NavLink to="/shop" className={({ isActive }) => (isActive ? 'text-accent' : 'text-stone-700 hover:text-stone-900')}>Shop</NavLink>
            <NavLink to="/contact" className={({ isActive }) => (isActive ? 'text-accent' : 'text-stone-700 hover:text-stone-900')}>Contact</NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6"><Outlet /></main>
      <footer className="border-t border-stone-200 bg-white">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-stone-500 sm:px-6">Visit the store for the full range.</p>
      </footer>
    </div>
  )
}
