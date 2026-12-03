import { Route, Routes } from 'react-router-dom'
import { PublicLayout } from '@/components/public/PublicLayout'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { RequireAdmin } from '@/components/admin/RequireAdmin'
import { Contact, Home, ItemPage, NotFound, Shop } from '@/pages/public/Stubs'
import Login from '@/pages/admin/Login'
import Overview from '@/pages/admin/Overview'
import Categories from '@/pages/admin/Categories'
import Items from '@/pages/admin/Items'
import ItemEdit from '@/pages/admin/ItemEdit'
import Settings from '@/pages/admin/Settings'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="c/:categorySlug" element={<Shop />} />
        <Route path="item/:slug" element={<ItemPage />} />
        <Route path="contact" element={<Contact />} />
        <Route path="about" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin" element={<RequireAdmin />}>
        <Route element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="categories" element={<Categories />} />
          <Route path="items" element={<Items />} />
          <Route path="items/new" element={<ItemEdit />} />
          <Route path="items/:id" element={<ItemEdit />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>
    </Routes>
  )
}
