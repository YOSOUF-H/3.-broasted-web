import MenuApp from '@/components/menu-app';
import { createClient } from '@/lib/supabase/server';
import type { Category, Product } from '@/lib/types';
export const revalidate = 0;
export default async function Home(){
 let products:Product[]=[]; let categories:Category[]=[]; let settings:any=undefined; let offers:any[]=[];
 try {
  const db=await createClient();
  const [{data:cats,error:catError},{data:rows,error:productError},{data:restaurantSettings},{data:activeOffers}]=await Promise.all([
   db.from('categories').select('id,name_ar,name_en,image_url,sort_order').eq('is_published',true).order('sort_order'),
   db.from('products').select('id,category_id,name_ar,name_en,description_ar,description_en,image_url,base_price_minor,is_available,is_featured,sort_order,product_variants(id,name_ar,name_en,price_minor,is_available),product_add_ons(add_ons(id,name_ar,name_en,price_minor,is_available))').eq('is_published',true).order('sort_order'),
   db.from('restaurant_settings').select('name_ar,name_en,whatsapp_number,address_ar,address_en,currency,opening_hours').eq('id',1).maybeSingle(),
   db.from('offers').select('id,product_id,discount_type,discount_value,starts_at,ends_at,created_at').eq('is_active',true).lte('starts_at',new Date().toISOString()).gte('ends_at',new Date().toISOString()),
  ]);
  if(!catError&&cats)categories=[{id:'all',name_ar:'الكل',name_en:'All',image_url:null,sort_order:-1},...cats];
  if(!productError&&rows)products=rows.map((p:any)=>({...p,variants:p.product_variants||[],add_ons:(p.product_add_ons||[]).map((x:any)=>x.add_ons).filter(Boolean)}));
  settings=restaurantSettings||undefined; offers=activeOffers||[];
 } catch {}
 return <MenuApp products={products} categories={categories} settings={settings} offers={offers}/>;
}
