import { readFileSync, writeFileSync } from "node:fs";
const path = "components/menu-app.tsx";
const raw = readFileSync(path, "utf8");
const crlf = raw.includes("\r\n");
let s = raw.replace(/\r\n/g, "\n");
if (s.includes("CartDrawer")) { console.log("المرحلة 1 مطبقة سابقاً"); process.exit(0); }
const at = (text, from = 0) => { const i = s.indexOf(text, from); if (i < 0) throw new Error("لم أجد: " + text + " — لم يتغير أي ملف"); return i; };
const swap = (text, next) => { at(text); s = s.replace(text, () => next); };
const cut = (a, b, next = "") => { s = s.slice(0, a) + next + s.slice(b); };

swap('from "@/lib/types";\nimport {', 'from "@/lib/types";\nimport CartDrawer from "@/components/cart-drawer";\nimport { useCart } from "@/lib/cart";\nimport {');
swap("const [cart, setCart] = useState<CartLine[]>([]);", "");
swap("const [busy, setBusy] = useState(false);", "");
cut(at("const [customer, setCustomer]"), at("const reduced ="));
const money = 'isAr ? "ar-PS" : "en-US");';
cut(at(money) + money.length, at("const filtered = useMemo("), `
  const onDropped = useCallback((d: { ar: string; en: string }[]) => {
    setNotice(\`أُزيل من سلتك لعدم توفره: \${d.map((x) => x.ar).join("، ")}\`);
    setTimeout(() => setNotice(""), 8000);
  }, []);
  const { cart, setCart, order, setOrder } = useCart(products, onDropped);
  `);
swap("useEffect, useMemo,", "useCallback, useEffect, useMemo,");
cut(at("const changeQty ="), s.lastIndexOf("return (", at("<main")));
const start = s.lastIndexOf("<AnimatePresence>", at("{cartOpen && ("));
const end = s.lastIndexOf("<AnimatePresence>", at("{notice && ("));
cut(start, end, `<CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} locale={locale} cart={cart} setCart={setCart}
        order={order} setOrder={setOrder} money={money} lineTotal={lineTotal} total={total} />
      `);
swap('className="min-h-screen pb-28"', 'className="public-menu min-h-screen pb-28"');

const css = readFileSync("app/globals.css", "utf8");
writeFileSync(path, crlf ? s.replace(/\n/g, "\r\n") : s);
if (!css.includes(".public-menu")) writeFileSync("app/globals.css", css + `
/* أهداف لمس 44×44 في الواجهة العامة */
.public-menu :is(button, a[href], input:not([type="radio"], [type="checkbox"])) { min-height: 44px; min-width: 44px; }
.public-menu a[href] { display: inline-flex; align-items: center; }
`);
console.log("تم تطبيق المرحلة 1");
