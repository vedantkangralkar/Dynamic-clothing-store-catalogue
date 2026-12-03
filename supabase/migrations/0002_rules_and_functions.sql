-- 0002_rules_and_functions.sql : business-rule triggers + helper functions

-- depth <= 3 and no cycles
create or replace function public.categories_check_depth() returns trigger
language plpgsql as $$
declare depth int := 1; cur uuid := new.parent_id;
begin
  if new.parent_id is not null then
    if new.parent_id = new.id then raise exception 'A category cannot be its own parent'; end if;
    if exists (select 1 from public.items where category_id = new.parent_id) then
      raise exception 'Cannot add a subcategory to a category that already has items';
    end if;
  end if;
  while cur is not null loop
    depth := depth + 1;
    if depth > 3 then raise exception 'Categories can be at most 3 levels deep'; end if;
    select parent_id into cur from public.categories where id = cur;
    if cur = new.id then raise exception 'Category cycle detected'; end if;
  end loop;
  -- also guard against moving a subtree too deep
  if tg_op = 'UPDATE' and exists (
    with recursive sub as (
      select id, 1 as d from public.categories where parent_id = new.id
      union all
      select c.id, s.d + 1 from public.categories c join sub s on c.parent_id = s.id
    ) select 1 from sub where d + depth > 3
  ) then raise exception 'Categories can be at most 3 levels deep'; end if;
  return new;
end $$;
create trigger categories_depth before insert or update of parent_id on public.categories
  for each row execute function public.categories_check_depth();

-- items only in leaf categories
create or replace function public.items_check_leaf() returns trigger
language plpgsql as $$
begin
  if exists (select 1 from public.categories where parent_id = new.category_id) then
    raise exception 'Items can only be added to categories that have no subcategories';
  end if;
  return new;
end $$;
create trigger items_leaf before insert or update of category_id on public.items
  for each row execute function public.items_check_leaf();

-- max 8 images per item
create or replace function public.item_images_check_limit() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.item_images where item_id = new.item_id) >= 8 then
    raise exception 'An item can have at most 8 images';
  end if;
  return new;
end $$;
create trigger item_images_limit before insert on public.item_images
  for each row execute function public.item_images_check_limit();

-- effective features = own + ancestors (ancestors first)
create or replace function public.get_effective_features(p_category_id uuid)
returns setof public.category_features
language sql stable as $$
  with recursive chain as (
    select id, parent_id, 0 as lvl from public.categories where id = p_category_id
    union all
    select c.id, c.parent_id, ch.lvl + 1 from public.categories c join chain ch on c.id = ch.parent_id
  )
  select f.* from public.category_features f join chain on chain.id = f.category_id
  order by chain.lvl desc, f.sort_order, f.created_at;
$$;
