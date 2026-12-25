-- Broasted restaurant schema. All prices are integer minor units (100 = 1.00).
create extension if not exists pgcrypto;
create table if not exists public.admin_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null default 'manager' check (role in ('owner','manager','staff')),
 created_at timestamptz not null default now()
);
create table if not exists public.categories (
 id uuid primary key default gen_random_uuid(), name_ar text not null, name_en text not null,
 image_url text, sort_order int not null default 0, is_published boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(), category_id uuid not null references public.categories(id) on delete restrict,
 name_ar text not null, name_en text not null, description_ar text not null default '', description_en text not null default '',
 image_url text, base_price_minor bigint not null check(base_price_minor>=0), is_available boolean not null default true,
 is_published boolean not null default false, is_featured boolean not null default false, sort_order int not null default 0,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.product_variants (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 name_ar text not null, name_en text not null, price_minor bigint not null check(price_minor>=0), is_available boolean not null default true, sort_order int not null default 0
);
create table if not exists public.add_ons (
 id uuid primary key default gen_random_uuid(), name_ar text not null, name_en text not null,
 price_minor bigint not null default 0 check(price_minor>=0), is_available boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.product_add_ons (
 product_id uuid not null references public.products(id) on delete cascade,
 add_on_id uuid not null references public.add_ons(id) on delete cascade,
 primary key(product_id,add_on_id)
);
create table if not exists public.offers (
 id uuid primary key default gen_random_uuid(), name_ar text not null, name_en text not null,
 product_id uuid references public.products(id) on delete cascade,
 discount_type text not null check(discount_type in ('percent','fixed')),
 discount_value bigint not null check(discount_value>0), starts_at timestamptz not null, ends_at timestamptz not null,
 image_url text, is_active boolean not null default false, created_at timestamptz not null default now(),
 check(ends_at>starts_at), check(discount_type<>'percent' or discount_value<=100)
);
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(), order_number bigint generated always as identity unique,
 status text not null default 'pending_confirmation' check(status in ('pending_confirmation','confirmed','preparing','ready','cancelled')),
 locale text not null default 'ar' check(locale in ('ar','en')), currency text not null default 'ILS',
 subtotal_minor bigint not null default 0 check(subtotal_minor>=0), discount_minor bigint not null default 0 check(discount_minor>=0), total_minor bigint not null default 0 check(total_minor>=0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
 product_id uuid references public.products(id) on delete set null, product_name text not null,
 variant_name text, quantity int not null check(quantity between 1 and 20), unit_price_minor bigint not null check(unit_price_minor>=0),
 line_total_minor bigint not null check(line_total_minor>=0), note text not null default '', removed_components text[] not null default '{}'
);
create table if not exists public.order_item_add_ons (
 id uuid primary key default gen_random_uuid(), order_item_id uuid not null references public.order_items(id) on delete cascade,
 add_on_id uuid references public.add_ons(id) on delete set null, add_on_name text not null, price_minor bigint not null check(price_minor>=0)
);
create table if not exists public.restaurant_settings (
 id int primary key default 1 check(id=1), name_ar text not null default 'بروستد', name_en text not null default 'Broasted',
 logo_url text, primary_color text not null default '#C40001', accent_color text not null default '#FEB518', background_color text not null default '#E9EAE4',
 whatsapp_number text not null default '970567335626', currency text not null default 'ILS', address_ar text not null default 'مواصي خانيونس — شمال مفترق شارع خمسة، مقابل كافيه نايس',
 address_en text not null default 'Mawasi, Khan Younis', opening_hours jsonb not null default '{}'::jsonb, social_links jsonb not null default '{}'::jsonb,
 updated_at timestamptz not null default now()
);
insert into public.restaurant_settings(id) values(1) on conflict(id) do nothing;
create index if not exists products_public_sort_idx on public.products(is_published,is_available,category_id,sort_order);
create index if not exists categories_sort_idx on public.categories(is_published,sort_order);
create index if not exists orders_created_status_idx on public.orders(created_at desc,status);
create index if not exists order_items_order_idx on public.order_items(order_id);
create index if not exists offers_active_dates_idx on public.offers(is_active,starts_at,ends_at);

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.admin_profiles where user_id=auth.uid())
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon,authenticated;

alter table public.admin_profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.add_ons enable row level security;
alter table public.product_add_ons enable row level security;
alter table public.offers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_item_add_ons enable row level security;
alter table public.restaurant_settings enable row level security;

create policy "admins read own profile" on public.admin_profiles for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "admins manage categories" on public.categories for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read published categories" on public.categories for select to anon,authenticated using(is_published);
create policy "admins manage products" on public.products for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read published products" on public.products for select to anon,authenticated using(is_published);
create policy "admins manage variants" on public.product_variants for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read available variants" on public.product_variants for select to anon,authenticated using(is_available and exists(select 1 from public.products p where p.id=product_id and p.is_published));
create policy "admins manage addons" on public.add_ons for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read available addons" on public.add_ons for select to anon,authenticated using(is_available);
create policy "admins manage product addon links" on public.product_add_ons for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read product addon links" on public.product_add_ons for select to anon,authenticated using(exists(select 1 from public.products p where p.id=product_id and p.is_published));
create policy "admins manage offers" on public.offers for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read current offers" on public.offers for select to anon,authenticated using(is_active and now() between starts_at and ends_at);
create policy "admins manage orders" on public.orders for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "admins manage order items" on public.order_items for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "admins manage order addons" on public.order_item_add_ons for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read restaurant settings" on public.restaurant_settings for select to anon,authenticated using(true);
create policy "admins update restaurant settings" on public.restaurant_settings for update to authenticated using(public.is_admin()) with check(public.is_admin());

-- Only this RPC can create guest orders. Prices and availability are read from PostgreSQL, never from browser payload.
create or replace function public.create_public_order(p_lines jsonb,p_locale text default 'ar') returns jsonb
language plpgsql security definer set search_path=public as $$
declare v_order_id uuid; v_order_no bigint; v_subtotal bigint:=0; v_total bigint:=0; v_line jsonb; v_product public.products%rowtype;
 v_variant public.product_variants%rowtype; v_variant_name text; v_base bigint; v_qty int; v_addon jsonb; v_addon_row public.add_ons%rowtype;
 v_item_id uuid; v_addon_names text[]; v_item jsonb; v_items jsonb:='[]'::jsonb; v_name text; v_discount bigint; v_discount_total bigint:=0; v_offer public.offers%rowtype;
begin
 if jsonb_typeof(p_lines)<>'array' or jsonb_array_length(p_lines)<1 or jsonb_array_length(p_lines)>30 then raise exception 'invalid lines'; end if;
 if p_locale not in ('ar','en') then raise exception 'invalid locale'; end if;
 insert into public.orders(locale,currency) select p_locale,currency from public.restaurant_settings where id=1 returning id,order_number into v_order_id,v_order_no;
 for v_line in select value from jsonb_array_elements(p_lines) loop
  v_qty:=(v_line->>'quantity')::int; if v_qty<1 or v_qty>20 then raise exception 'invalid quantity'; end if;
  select * into v_product from public.products where id=(v_line->>'product_id')::uuid and is_published and is_available;
  if not found then raise exception 'product unavailable'; end if;
  v_base:=v_product.base_price_minor; v_variant_name:=null;
  if coalesce(v_line->>'variant_id','')<>'' and v_line->>'variant_id'<>'null' then
   select * into v_variant from public.product_variants where id=(v_line->>'variant_id')::uuid and product_id=v_product.id and is_available;
   if not found then raise exception 'variant unavailable'; end if;
   v_base:=v_variant.price_minor; v_variant_name:=case when p_locale='ar' then v_variant.name_ar else v_variant.name_en end;
  end if;
  v_addon_names:='{}';
  for v_addon in select value from jsonb_array_elements(coalesce(v_line->'add_on_ids','[]'::jsonb)) loop
   select a.* into v_addon_row from public.add_ons a join public.product_add_ons pa on pa.add_on_id=a.id where a.id=(v_addon#>>'{}')::uuid and pa.product_id=v_product.id and a.is_available;
   if not found then raise exception 'addon unavailable'; end if;
   v_base:=v_base+v_addon_row.price_minor;
   v_addon_names:=array_append(v_addon_names,case when p_locale='ar' then v_addon_row.name_ar else v_addon_row.name_en end);
  end loop;
  v_discount:=0;
  select * into v_offer from public.offers where product_id=v_product.id and is_active and now() between starts_at and ends_at order by (case when discount_type='percent' then 1 else 0 end) desc, created_at desc limit 1;
  if found then
   if v_offer.discount_type='percent' then v_discount:=least(v_base,(v_base*v_offer.discount_value)/100); else v_discount:=least(v_base,v_offer.discount_value); end if;
  end if;
  v_name:=case when p_locale='ar' then v_product.name_ar else v_product.name_en end;
  insert into public.order_items(order_id,product_id,product_name,variant_name,quantity,unit_price_minor,line_total_minor,note,removed_components)
   values(v_order_id,v_product.id,v_name,v_variant_name,v_qty,v_base,v_base*v_qty,coalesce(v_line->>'note',''),array(select jsonb_array_elements_text(coalesce(v_line->'removed','[]'::jsonb)))) returning id into v_item_id;
  for v_addon in select value from jsonb_array_elements(coalesce(v_line->'add_on_ids','[]'::jsonb)) loop
   select a.* into v_addon_row from public.add_ons a where a.id=(v_addon#>>'{}')::uuid;
   insert into public.order_item_add_ons(order_item_id,add_on_id,add_on_name,price_minor) values(v_item_id,v_addon_row.id,case when p_locale='ar' then v_addon_row.name_ar else v_addon_row.name_en end,v_addon_row.price_minor);
  end loop;
  v_subtotal:=v_subtotal+v_base*v_qty; v_discount_total:=v_discount_total+v_discount*v_qty;
  v_item:=jsonb_build_object('name',v_name,'quantity',v_qty,'variant',v_variant_name,'addons',to_jsonb(v_addon_names),'note',coalesce(v_line->>'note',''),'line_total_minor',(v_base-v_discount)*v_qty);
  v_items:=v_items||jsonb_build_array(v_item);
 end loop;
 -- Active valid product discounts are applied server-side; one best discount per line.
 -- For this starter, fixed discounts are per unit and percentage discounts are capped at 100%.
 update public.orders set subtotal_minor=v_subtotal,discount_minor=v_discount_total,total_minor=greatest(0,v_subtotal-v_discount_total) where id=v_order_id;
 return jsonb_build_object('order_id',v_order_id,'order_number',v_order_no,'subtotal_minor',v_subtotal,'discount_minor',v_discount_total,'total_minor',greatest(0,v_subtotal-v_discount_total),'items',v_items);
exception when others then
 if v_order_id is not null then delete from public.orders where id=v_order_id; end if;
 raise;
end; $$;
revoke all on function public.create_public_order(jsonb,text) from public;
grant execute on function public.create_public_order(jsonb,text) to anon,authenticated;

-- Storage bucket for admin-managed menu and offer images.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('menu-images','menu-images',true,5242880,array['image/png','image/jpeg','image/webp']) on conflict(id) do nothing;
create policy "public view menu images" on storage.objects for select to anon,authenticated using(bucket_id='menu-images');
create policy "admins upload menu images" on storage.objects for insert to authenticated with check(bucket_id='menu-images' and public.is_admin());
create policy "admins update menu images" on storage.objects for update to authenticated using(bucket_id='menu-images' and public.is_admin()) with check(bucket_id='menu-images' and public.is_admin());
create policy "admins delete menu images" on storage.objects for delete to authenticated using(bucket_id='menu-images' and public.is_admin());
