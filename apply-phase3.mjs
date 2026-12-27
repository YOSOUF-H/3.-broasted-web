import { readFileSync, writeFileSync } from "node:fs";
const P = { app: "components/menu-app.tsx", drawer: "components/cart-drawer.tsx", page: "app/page.tsx", css: "app/globals.css" };
const f = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, readFileSync(p, "utf8").replace(/\r\n/g, "\n")]));
if (f.app.includes("useDialog")) { console.log("المرحلة 3 مطبقة سابقاً"); process.exit(0); }
if (!f.app.includes("MenuList")) throw new Error("طبّق المرحلة 2 أولاً");
const fail = (t) => { throw new Error("لم أجد: " + t + " — لم يتغير أي ملف"); };
const at = (t, from = 0, k = "app") => { const i = f[k].indexOf(t, from); return i < 0 ? fail(t) : i; };
const swap = (t, n, k = "app") => { at(t, 0, k); f[k] = f[k].replace(t, () => n); };
const re = (r, n) => { if (!r.test(f.app)) fail(r); f.app = f.app.replace(r, n); };
const cut = (a, b, n) => { f.app = f.app.slice(0, a) + n + f.app.slice(b); };

// رابط الإدارة
re(/<a\s+href="\/admin"[\s\S]*?<\/a>/, () => '<span className="w-16" aria-hidden="true" />');

// حركة دخول واحدة بدل الآلة الكاتبة
cut(at("function TypewriterText"), at("export default function MenuApp"), `function TypewriterText({ text, className = "" }: { text: string; className?: string }) {
  return <span className={className}>{text}</span>;
}

`);
swap("hero-reveal hero-reveal-1 ", "");
swap("hero-reveal hero-reveal-5 ", "");
swap('className="hero-brand-lockup ', 'className="hero-reveal hero-reveal-2 hero-brand-lockup ');
const t1 = f.css.indexOf("/* Character-paced typewriter"), t2 = f.css.indexOf(".brand-footer {");
if (t1 >= 0 && t2 > t1) f.css = f.css.slice(0, t1) + f.css.slice(t2);
f.css = f.css.replace(/\s*\.hero-typewriter \{[^}]*\}/g, "");

// الشارة
const badge = at('<span className="rounded-full bg-[#FEB518] px-3 py-1 text-xs font-extrabold');
cut(badge, at("</span>", badge) + 7, `{current.is_featured && (
                        <span className="rounded-full bg-[#FEB518] px-3 py-1 text-xs font-extrabold text-[#271b17]">{isAr ? "مميز" : "Featured"}</span>
                      )}`);

// ساعات العمل
swap("currency?: string;", "currency?: string;\n    opening_hours?: Record<string, unknown>;");
swap("address_en,currency", "address_en,currency,opening_hours", "page");
const clock = at("<Clock");
const boxStart = f.app.lastIndexOf("<div", clock);
cut(boxStart, at("</div>", clock) + 6, `{hours && (
            <div className="flex items-center gap-2 text-sm">
              <Clock className="shrink-0 text-[#C40001]" size={18} />
              <span>{hours}</span>
            </div>
          )}`);
swap("grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-3", "flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm");

// الأسهم
const arrow = (label, from, to) => { const i = at(label); const j = at(from, i); cut(j, j + from.length, to); };
arrow('"Previous meal"', "<ChevronRight />", "{isAr ? <ChevronRight /> : <ChevronLeft />}");
arrow('"Next meal"', "<ChevronLeft />", "{isAr ? <ChevronLeft /> : <ChevronRight />}");
swap('<ChevronLeft className="ms-2" />', '{isAr ? <ChevronLeft className="ms-2" /> : <ChevronRight className="ms-2" />}');

// اللغة، ساعات العمل، النافذة
swap('const isAr = locale === "ar";', `const isAr = locale === "ar";
  const [localeReady, setLocaleReady] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem("broasted-locale") === "en") setLocale("en"); } catch {}
    setLocaleReady(true);
  }, []);
  useEffect(() => {
    if (!localeReady) return;
    try { localStorage.setItem("broasted-locale", locale); } catch {}
    document.documentElement.lang = locale;
    document.documentElement.dir = isAr ? "rtl" : "ltr";
  }, [locale, localeReady, isAr]);
  const opening = settings?.opening_hours ?? {};
  const hours = typeof opening[locale] === "string" ? (opening[locale] as string) : Object.entries(opening)
    .filter(([k, v]) => k !== "ar" && k !== "en" && typeof v === "string" && v)
    .map(([k, v]) => \`\${k}: \${v}\`).join(" · ");
  const modalRef = useDialog(!!custom, () => setCustom(null));`);
re(/setNotice\(`أُزيل من سلتك[^\n]*/, () => `let en = false;
    try { en = localStorage.getItem("broasted-locale") === "en"; } catch {}
    setNotice(en ? \`Removed (unavailable): \${d.map((x) => x.en).join(", ")}\` : \`أُزيل من سلتك لعدم توفره: \${d.map((x) => x.ar).join("، ")}\`);`);
swap("onClick={(e) => e.stopPropagation()}", 'ref={modalRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={isAr ? "خصص وجبتك" : "Customize meal"}\n              onClick={(e) => e.stopPropagation()}');

// تسميات الأزرار
swap("<button onClick={() => setCustom(null)}>", '<button onClick={() => setCustom(null)} aria-label={isAr ? "إغلاق" : "Close"}>');
swap("onClick={() => setQuantity((q) => Math.max(", 'aria-label={isAr ? "إنقاص الكمية" : "Decrease quantity"}\n                    onClick={() => setQuantity((q) => Math.max(');
swap("onClick={() => setQuantity((q) => Math.min(", 'aria-label={isAr ? "زيادة الكمية" : "Increase quantity"}\n                    onClick={() => setQuantity((q) => Math.min(');
swap("className={`menu-thumb", "aria-label={name(p)}\n                      aria-current={i === active}\n                      className={`menu-thumb");
swap('placeholder={isAr ? "ابحث عن وجبتك"', 'aria-label={isAr ? "بحث" : "Search"}\n              placeholder={isAr ? "ابحث عن وجبتك"');
swap('import CartDrawer', 'import { useDialog } from "@/lib/use-dialog";\nimport CartDrawer');

// السلة
swap("import { cartSignature", 'import { useDialog } from "@/lib/use-dialog";\nimport { cartSignature', "drawer");
swap("const t = (a: string, e: string) => (ar ? a : e);", "const t = (a: string, e: string) => (ar ? a : e);\n  const dialogRef = useDialog(open, onClose);", "drawer");
swap('<motion.div role="dialog"', '<motion.div ref={dialogRef} tabIndex={-1} role="dialog"', "drawer");
swap("{tried && addressError &&", '{delivery && <p className="text-sm font-bold">{t("رسوم التوصيل تُحدد عند تأكيد الطلب", "The delivery fee is set when your order is confirmed")}</p>}\n                      {tried && addressError &&', "drawer");

for (const [k, p] of Object.entries(P)) writeFileSync(p, f[k]);
console.log("تم تطبيق المرحلة 3");
