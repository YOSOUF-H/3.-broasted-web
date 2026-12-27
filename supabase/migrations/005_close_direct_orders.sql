-- شغّله فقط بعد نشر الكود الجديد ونجاح طلب تجريبي.
revoke execute on function public.create_public_order_with_customer(jsonb,text,text,text,text,text,text) from public, anon, authenticated;
revoke execute on function public.create_public_order(jsonb,text) from public, anon, authenticated;
