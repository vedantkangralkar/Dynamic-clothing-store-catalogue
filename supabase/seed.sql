-- OPTIONAL sample data. Run manually in the Supabase SQL editor (NOT a migration).
-- Safe to run once on an empty catalog. Re-running will fail on duplicate slugs.
do $$
declare
  v_shirt uuid; v_plain uuid; v_checks uuid; v_pant uuid; v_suit uuid;
begin
  insert into categories (name, slug, description, sort_order)
    values ('Shirt', 'shirt', 'Shirts for every occasion', 1) returning id into v_shirt;
  insert into categories (parent_id, name, slug, sort_order)
    values (v_shirt, 'Plain Shirt', 'plain-shirt', 1) returning id into v_plain;
  insert into categories (parent_id, name, slug, sort_order)
    values (v_shirt, 'Checks Shirt', 'checks-shirt', 2) returning id into v_checks;
  insert into categories (name, slug, sort_order) values ('Pant', 'pant', 2) returning id into v_pant;
  insert into categories (name, slug, sort_order) values ('Suit', 'suit', 3) returning id into v_suit;

  -- Features on "Shirt" are inherited by Plain Shirt and Checks Shirt
  insert into category_features (category_id, name, key, type, options, is_required, show_in_filter, sort_order) values
    (v_shirt, 'Sleeve', 'sleeve', 'select', '{Long,Sleeveless}', true, true, 0),
    (v_shirt, 'Size', 'size', 'multiselect', '{S,M,L,XL,XXL}', false, true, 1),
    (v_checks, 'Check style', 'check_style', 'select', '{Small,Large,Gingham}', false, true, 0),
    (v_pant, 'Fit', 'fit', 'select', '{Slim,Regular,Relaxed}', false, true, 0),
    (v_pant, 'Size', 'size', 'multiselect', '{28,30,32,34,36,38}', false, true, 1),
    (v_suit, 'Pieces', 'pieces', 'select', '{2-piece,3-piece}', false, true, 0);
end $$;
