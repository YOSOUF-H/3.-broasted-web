insert into public.categories(id,name_ar,name_en,sort_order,is_published) values
 ('10000000-0000-4000-8000-000000000001','بروستد','Broasted',1,true),
 ('10000000-0000-4000-8000-000000000002','برغر','Burgers',2,true),
 ('10000000-0000-4000-8000-000000000003','المقبلات','Sides',3,true)
on conflict(id) do nothing;
insert into public.products(id,category_id,name_ar,name_en,description_ar,description_en,base_price_minor,is_available,is_published,is_featured,sort_order) values
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','وجبة بروستد','Broasted Meal','قطع دجاج مقرمشة مع البطاطا والصوص.','Crispy chicken pieces with fries and sauce.',2800,true,true,true,1),
 ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','برغر الدجاج','Chicken Burger','دجاج مقرمش وخس وصوص بروستد.','Crispy chicken, lettuce and Broasted sauce.',2200,true,true,false,2),
 ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000003','بطاطا مقلية','French Fries','بطاطا ذهبية مقرمشة.','Golden crispy fries.',900,true,true,false,3)
on conflict(id) do nothing;
insert into public.product_variants(product_id,name_ar,name_en,price_minor,sort_order) values
 ('20000000-0000-4000-8000-000000000001','4 قطع','4 pieces',2800,1),
 ('20000000-0000-4000-8000-000000000001','8 قطع','8 pieces',4900,2);
insert into public.add_ons(id,name_ar,name_en,price_minor) values
 ('30000000-0000-4000-8000-000000000001','صوص إضافي','Extra sauce',300),
 ('30000000-0000-4000-8000-000000000002','بطاطا إضافية','Extra fries',500),
 ('30000000-0000-4000-8000-000000000003','جبنة','Cheese',300)
on conflict(id) do nothing;
insert into public.product_add_ons(product_id,add_on_id) values
 ('20000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001'),
 ('20000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002'),
 ('20000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000003') on conflict do nothing;
