-- منع تكرار الطلب وتحديد معدل الطلبات. لا يغيّر الطلبات أو منطق التسعير الحالي.
create table if not exists public.order_requests (
  request_id uuid primary key,
  client_key text not null,
  phone text not null default '',
  result jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists order_requests_client_idx on public.order_requests(client_key, created_at);
alter table public.order_requests enable row level security;
revoke all on public.order_requests from anon, authenticated;

create or replace function public.create_public_order_guarded(
  p_request_id uuid, p_client_key text, p_lines jsonb, p_locale text,
  p_customer_name text, p_customer_phone text, p_fulfillment_type text,
  p_delivery_address text, p_customer_note text
) returns jsonb
language plpgsql security definer set search_path=public as $$
declare
  v_result jsonb;
  v_phone text := regexp_replace(coalesce(p_customer_phone,''), '[^0-9]', '', 'g');
begin
  perform pg_advisory_xact_lock(1, hashtext(p_request_id::text));
  select result into v_result from public.order_requests where request_id = p_request_id;
  if found then return v_result; end if;

  perform pg_advisory_xact_lock(2, hashtext(p_client_key));
  delete from public.order_requests where created_at < now() - interval '2 days';
  -- الحدود: 10 طلبات للشبكة الواحدة و3 للهاتف الواحد كل 10 دقائق
  if (select count(*) from public.order_requests
        where client_key = p_client_key and created_at > now() - interval '10 minutes') >= 10
     or (v_phone <> '' and (select count(*) from public.order_requests
        where phone = v_phone and created_at > now() - interval '10 minutes') >= 3) then
    raise exception 'rate_limited';
  end if;

  v_result := public.create_public_order_with_customer(p_lines, p_locale, p_customer_name,
    p_customer_phone, p_fulfillment_type, p_delivery_address, p_customer_note);
  insert into public.order_requests(request_id, client_key, phone, result)
    values (p_request_id, p_client_key, v_phone, v_result);
  return v_result;
end;
$$;
revoke all on function public.create_public_order_guarded(uuid,text,jsonb,text,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.create_public_order_guarded(uuid,text,jsonb,text,text,text,text,text,text) to service_role;
