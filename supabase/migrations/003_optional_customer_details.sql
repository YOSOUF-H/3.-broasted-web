-- Make customer name and phone optional without changing existing orders or pricing logic.
-- Apply this migration after 002_order_customer_and_completion.sql.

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
  if p_fulfillment_type not in ('pickup','delivery') then
    raise exception 'invalid fulfillment type';
  end if;

  if p_fulfillment_type='delivery'
     and nullif(trim(coalesce(p_delivery_address,'')),'') is null then
    raise exception 'delivery address is required';
  end if;

  v_result := public.create_public_order(p_lines,p_locale);
  v_order_id := (v_result->>'order_id')::uuid;

  -- Keep persisted item line totals aligned with the server-calculated discount.
  update public.order_items oi
  set line_total_minor = greatest(0, oi.unit_price_minor - coalesce((
    select case when ofr.discount_type='percent'
      then least(oi.unit_price_minor,(oi.unit_price_minor*ofr.discount_value)/100)
      else least(oi.unit_price_minor,ofr.discount_value) end
    from public.offers ofr
    where ofr.product_id=oi.product_id
      and ofr.is_active
      and now() between ofr.starts_at and ofr.ends_at
    order by (case when ofr.discount_type='percent' then 1 else 0 end) desc,
      ofr.created_at desc
    limit 1
  ),0))*oi.quantity
  where oi.order_id=v_order_id;

  update public.orders set
    customer_name=nullif(trim(coalesce(p_customer_name,'')),''),
    customer_phone=nullif(trim(coalesce(p_customer_phone,'')),''),
    fulfillment_type=p_fulfillment_type,
    delivery_address=case
      when p_fulfillment_type='delivery'
      then nullif(trim(coalesce(p_delivery_address,'')),'')
      else null
    end,
    customer_note=nullif(trim(coalesce(p_customer_note,'')),'')
  where id=v_order_id;

  return v_result;
end;
$$;

revoke all on function public.create_public_order_with_customer(jsonb,text,text,text,text,text,text) from public;
grant execute on function public.create_public_order_with_customer(jsonb,text,text,text,text,text,text) to anon,authenticated;
