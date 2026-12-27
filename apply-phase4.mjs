import { readFileSync, writeFileSync } from "node:fs";
const P = { route: "app/api/orders/route.ts", drawer: "components/cart-drawer.tsx", app: "components/menu-app.tsx" };
const f = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, readFileSync(p, "utf8").replace(/\r\n/g, "\n")]));
if (f.route.includes("create_public_order_guarded")) { console.log("مطبقة سابقاً"); process.exit(0); }
const swap = (k, t, n) => { if (!f[k].includes(t)) throw new Error(`لم أجد في ${P[k]}: ${t} — لم يتغير أي ملف`); f[k] = f[k].replace(t, () => n); };

swap("route", "import { z } from 'zod';", "import { z } from 'zod';\nimport { createHash, randomUUID } from 'node:crypto';\nimport { createClient as createAdmin } from '@supabase/supabase-js';");
swap("route", "const schema=z.object({", "const schema=z.object({\n request_id:z.string().uuid().optional(),");
swap("route", "const db=await createClient();", `const db=await createClient();
  const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!serviceKey){console.error('SUPABASE_SERVICE_ROLE_KEY is missing');return NextResponse.json({error:'تعذر معالجة الطلب'},{status:500});}
  const admin=createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'unknown';
  const clientKey=createHash('sha256').update(ip).digest('hex');`);
swap("route", "db.rpc('create_public_order_with_customer',{", "admin.rpc('create_public_order_guarded',{\n   p_request_id:parsed.data.request_id??randomUUID(),p_client_key:clientKey,");
swap("route", "if(error)return", "if(error?.message.includes('rate_limited'))return NextResponse.json({error:'طلبات كثيرة خلال وقت قصير'},{status:429});\n  if(error)return");

swap("drawer", "body: JSON.stringify({", "body: withRequestId({");
swap("drawer", "const sent = () => { ", "const sent = () => { clearRequestId(); ");
swap("drawer", "const phone = String(data.whatsapp_number", `if (res.status === 429) {
        win?.close();
        setError(t("وصلتنا طلبات كثيرة خلال وقت قصير. انتظر 10 دقائق أو تواصل مع المطعم.", "Too many orders in a short time. Wait 10 minutes or contact the restaurant."));
        return;
      }
      const phone = String(data.whatsapp_number`);
swap("drawer", "import { cartSignature", 'import { clearRequestId, withRequestId } from "@/lib/request-id";\nimport { cartSignature');

// وجبات خلفية أوضح، والأسهم أسفلها حتى لا تغطيها
swap("app", "x: offset * (isAr ? -70 : 70), scale: 1 - offset * 0.22, opacity: 1 - offset * 0.4", "x: offset * (isAr ? -80 : 80), scale: 1 - offset * 0.18, opacity: 1 - offset * 0.15");
f.app = f.app.replace(/(menu-arrow absolute (?:start|end)-0 )top-1\/2/g, "$1bottom-0");

for (const [k, p] of Object.entries(P)) writeFileSync(p, f[k]);
console.log("تم التطبيق");
