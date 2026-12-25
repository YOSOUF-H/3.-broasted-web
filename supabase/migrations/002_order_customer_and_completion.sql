-- Additive upgrade: preserve all existing orders and extend them for real restaurant operations.
alter table public.orders
  add column if not exists customer_name text,
  add column if not exists customer_phone text,
  add column if not exists fulfillment_type text not null default 'pickup',
  add column if not exists delivery_address text,
  add column if not exists customer_note text;

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending_confirmation','confirmed','preparing','ready','completed','cancelled'));

alter table public.orders drop constraint if exists orders_fulfillment_type_check;
alter table public.orders add constraint orders_fulfillment_type_check
  check (fulfillment_type in ('pickup','delivery'));

create index if not exists orders_phone_idx on public.orders(customer_phone);

-- Keep the existing trusted pricing RPC intact; this wrapper adds validated customer details.
create or replace function public.create_public_order_with_customer(
  p_lines jsonb,
  p_locale text default 'ar',
  p_customer_name text default null,
  p_customer_phone text default null,
  p_fulfillment_type text default 'pickup',
  p_delivery_address text default null,
  p_customer_note text default null
) returns jsonb
language plpgsql security definer set search_path=public as $$
declare
  v_result jsonb;
  v_order_id uuid;
begin
    if nullif(trim(coalesce(p_customer_name,'')),'') is null then
    raise exception 'customer name is required';
  end if;
  if nullif(regexp_replace(coalesce(p_customer_phone,''),'[^0-9+]','','g'),'') is null then
    raise exception 'customer phone is required';
  end if;
  if p_fulfillment_type not in ('pickup','delivery') then
    raise exception 'invalid fulfillment type';
  end if;
  if p_fulfillment_type='delivery' and nullif(trim(coalesce(p_delivery_address,'')),'') is null then
    raise exception 'delivery address is required';
  end if;

  v_result := public.create_public_order(p_lines,p_locale);
  v_order_id := (v_result->>'order_id')::uuid;

  -- Keep the persisted item line totals aligned with the server-calculated discount.
  update public.order_items oi
  set line_total_minor = greatest(0, oi.unit_price_minor - coalesce((
    select case when ofr.discount_type='percent'
      then least(oi.unit_price_minor,(oi.unit_price_minor*ofr.discount_value)/100)
      else least(oi.unit_price_minor,ofr.discount_value) end
    from public.offers ofr
    where ofr.product_id=oi.product_id and ofr.is_active and now() between ofr.starts_at and ofr.ends_at
    order by (case when ofr.discount_type='percent' then 1 else 0 end) desc, ofr.created_at desc
    limit 1
  ),0))*oi.quantity
  where oi.order_id=v_order_id;

    update public.orders set
    customer_name=nullif(trim(coalesce(p_customer_name,'')),''),
    customer_phone=nullif(trim(coalesce(p_customer_phone,'')),''),
    fulfillment_type=p_fulfillment_type,
    delivery_address=case when p_fulfillment_type='delivery' then trim(p_delivery_address) else null end,
    customer_note=nullif(trim(coalesce(p_customer_note,'')),'')
  where id=v_order_id;
  return v_result;
end;
$$;

revoke all on function public.create_public_order_with_customer(jsonb,text,text,text,text,text,text) from public;
grant execute on function public.create_public_order_with_customer(jsonb,text,text,text,text,text,text) to anon,authenticated;

-- Public callers must use the customer-aware wrapper; it delegates to the trusted pricing function.
revoke execute on function public.create_public_order(jsonb,text) from anon,authenticated;
