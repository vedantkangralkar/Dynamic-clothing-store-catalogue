-- 0001_schema.sql : tables, helpers, triggers, indexes
create extension if not exists pgcrypto;

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- admins -------------------------------------------------------------
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- categories ---------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id) on delete restrict,
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text check (char_length(description) <= 500),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index categories_parent_idx on public.categories(parent_id);
create trigger categories_updated before update on public.categories
  for each row execute function public.set_updated_at();

-- category_features --------------------------------------------------
create table public.category_features (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  key text not null check (key ~ '^[a-z0-9_]+$'),
  type text not null check (type in ('select','multiselect','text','number','boolean')),
  options text[] not null default '{}',
  is_required boolean not null default false,
  show_in_filter boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id, key)
);
create index category_features_cat_idx on public.category_features(category_id);
create trigger category_features_updated before update on public.category_features
  for each row execute function public.set_updated_at();

-- items --------------------------------------------------------------
create table public.items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text check (char_length(description) <= 4000),
  price numeric(12,2) check (price is null or price >= 0),
  currency text not null default 'INR',
  feature_values jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published')),
  is_featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index items_category_idx on public.items(category_id);
create index items_status_idx on public.items(status, created_at desc);
create index items_feature_values_idx on public.items using gin (feature_values);
create trigger items_updated before update on public.items
  for each row execute function public.set_updated_at();

-- item_images --------------------------------------------------------
create table public.item_images (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  path text not null,
  alt text check (char_length(alt) <= 200),
  sort_order int not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index item_images_item_idx on public.item_images(item_id, sort_order);
create unique index item_images_one_primary on public.item_images(item_id) where is_primary;

-- store_settings (single row) ---------------------------------------
create table public.store_settings (
  id boolean primary key default true check (id),
  store_name text not null default 'My Clothing Store',
  phone text,
  whatsapp text,
  address text,
  maps_url text,
  opening_hours text,
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (true);
create trigger store_settings_updated before update on public.store_settings
  for each row execute function public.set_updated_at();
