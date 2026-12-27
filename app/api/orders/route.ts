import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { createHash, randomUUID } from 'node:crypto';
import { createClient as createAdmin } from '@supabase/supabase-js';

const schema=z.object({
 request_id:z.string().uuid().optional(),
 locale:z.enum(['ar','en']).default('ar'),
 customer:z.object({
name: z.string().trim().max(100).optional().default(''),
phone: z.string().trim().max(25).optional().default(''),
  fulfillment_type:z.enum(['pickup','delivery']),
  address:z.string().trim().max(300).optional().default(''),
  note:z.string().trim().max(300).optional().default(''),
 }),
 lines:z.array(z.object({product_id:z.string().uuid(),variant_id:z.string().uuid().nullable().optional(),add_on_ids:z.array(z.string().uuid()).max(20).default([]),quantity:z.number().int().min(1).max(20),note:z.string().max(300).default(''),removed:z.array(z.string().max(80)).max(20).default([])})).min(1).max(30),
}).refine(v=>v.customer.fulfillment_type!=='delivery'||v.customer.address.length>=5,{path:['customer','address'],message:'عنوان التوصيل مطلوب'});

export async function POST(req:Request){
 try {
  const parsed=schema.safeParse(await req.json());
  if(!parsed.success)return NextResponse.json({error:'يرجى مراجعة بيانات العميل والطلب',details:parsed.error.flatten()},{status:400});
  const db=await createClient();
  const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!serviceKey){console.error('SUPABASE_SERVICE_ROLE_KEY is missing');return NextResponse.json({error:'تعذر معالجة الطلب'},{status:500});}
  const admin=createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'unknown';
  const clientKey=createHash('sha256').update(ip).digest('hex');
  const {data,error}=await admin.rpc('create_public_order_guarded',{
   p_request_id:parsed.data.request_id??randomUUID(),p_client_key:clientKey,
   p_lines:parsed.data.lines,p_locale:parsed.data.locale,
   p_customer_name:parsed.data.customer.name,p_customer_phone:parsed.data.customer.phone,
   p_fulfillment_type:parsed.data.customer.fulfillment_type,
   p_delivery_address:parsed.data.customer.address||null,p_customer_note:parsed.data.customer.note||null,
  });
  if(error?.message.includes('rate_limited'))return NextResponse.json({error:'طلبات كثيرة خلال وقت قصير'},{status:429});
  if(error)return NextResponse.json({error:'تعذر إنشاء الطلب. تحقق من توفر الأصناف ثم حاول مجددًا.'},{status:400});
  const order=data as {order_id:string;order_number:string;total_minor:number;items:{name:string;quantity:number;variant:string|null;addons:string[];note:string;line_total_minor:number}[]};
  const settings=await db.from('restaurant_settings').select('whatsapp_number,currency').eq('id',1).maybeSingle();
  const phone=(settings.data?.whatsapp_number||process.env.RESTAURANT_WHATSAPP||'970567335626').replace(/\D/g,'');
  const ar=parsed.data.locale==='ar';
  const lines=order.items.map(i=>`• ${i.name} × ${i.quantity}${i.variant?` (${i.variant})`:''}${i.addons.length?` + ${i.addons.join(', ')}`:''}${i.note?`\n  ملاحظة: ${i.note}`:''} — ${(i.line_total_minor/100).toFixed(2)}`).join('\n');
  const c=parsed.data.customer;
  const customer=`${ar?'العميل':'Customer'}: ${c.name}\n${ar?'الهاتف':'Phone'}: ${c.phone}\n${ar?'طريقة الاستلام':'Fulfillment'}: ${c.fulfillment_type==='delivery'?(ar?'توصيل':'Delivery'):(ar?'استلام من المطعم':'Pickup')}${c.fulfillment_type==='delivery'?`\n${ar?'العنوان':'Address'}: ${c.address}`:''}${c.note?`\n${ar?'ملاحظة العميل':'Customer note'}: ${c.note}`:''}`;
  const message=`${ar?'طلب جديد من بروستد':'New Broasted order'}\n${ar?'رقم الطلب':'Order'}: ${order.order_number}\n\n${customer}\n\n${lines}\n\n${ar?'الإجمالي':'Total'}: ${(order.total_minor/100).toFixed(2)} ${settings.data?.currency||'ILS'}\n${ar?'الحالة: بانتظار تأكيد المطعم':'Status: Awaiting restaurant confirmation'}`;
  return NextResponse.json({order_id:order.order_id,order_number:order.order_number,total_minor:order.total_minor,whatsapp_number:phone,whatsapp_message:message});
 }catch{return NextResponse.json({error:'تعذر معالجة الطلب'},{status:500})}
}
