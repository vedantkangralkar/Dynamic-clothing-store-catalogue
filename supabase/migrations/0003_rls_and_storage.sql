-- 0003_rls_and_storage.sql : RLS on every table + API grants + storage bucket

alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.category_features enable row level security;
alter table public.items enable row level security;
alter table public.item_images enable row level security;
alter table public.store_settings enable row level security;

-- API grants ---------------------------------------------------------
-- New Supabase projects no longer expose public tables to the Data API automatically,
-- so the roles need explicit privileges. RLS (below) still decides which rows are visible/writable.
grant usage on schema public to anon, authenticated;

-- Public visitors (anon): read-only
grant select on public.categories, public.category_features,
                public.items, public.item_images, public.store_settings to anon;

-- Signed-in users: full table access, but every write is restricted to admins by RLS
grant select, insert, update, delete on public.categories, public.category_features,
                public.items, public.item_images to authenticated;
grant select, update on public.store_settings to authenticated;
grant select on public.admins to authenticated;

-- admins: a user can read only their own row; no writes via API
create policy admins_self_read on public.admins for select to authenticated
  using (user_id = auth.uid());

-- categories / features: public read, admin write
create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy categories_admin_write on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy features_read on public.category_features for select to anon, authenticated using (true);
create policy features_admin_write on public.category_features for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- items: public sees published only; admin sees/writes all
create policy items_public_read on public.items for select to anon, authenticated
  using (status = 'published' or public.is_admin());
create policy items_admin_write on public.items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- item_images: visible when parent item is published (or admin)
create policy item_images_public_read on public.item_images for select to anon, authenticated
  using (public.is_admin() or exists (
    select 1 from public.items i where i.id = item_images.item_id and i.status = 'published'));
create policy item_images_admin_write on public.item_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- store_settings: public read, admin update
create policy settings_read on public.store_settings for select to anon, authenticated using (true);
create policy settings_admin_update on public.store_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Storage bucket: public read, admin-only write/delete, 5 MB, image allowlist
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog-images', 'catalog-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

create policy catalog_images_public_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'catalog-images');
create policy catalog_images_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'catalog-images' and public.is_admin());
create policy catalog_images_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'catalog-images' and public.is_admin())
  with check (bucket_id = 'catalog-images' and public.is_admin());
create policy catalog_images_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'catalog-images' and public.is_admin());
