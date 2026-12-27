import { readFileSync, writeFileSync, existsSync } from "node:fs";
const read = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
let s = read("components/menu-app.tsx");
let css = read("app/globals.css");
let drawer = read("components/cart-drawer.tsx");
if (s.includes("MenuList")) { console.log("المرحلة 2 مطبقة سابقاً"); process.exit(0); }
if (!s.includes("CartDrawer")) throw new Error("طبّق المرحلة 1 أولاً");
const at = (t, from = 0) => { const i = s.indexOf(t, from); if (i < 0) throw new Error("لم أجد: " + t + " — لم يتغير أي ملف"); return i; };
const swap = (t, n) => { at(t); s = s.replace(t, () => n); };
const cut = (a, b, n) => { s = s.slice(0, a) + n + s.slice(b); };

swap('import CartDrawer', 'import MenuList from "@/components/menu-list";\nimport PriceTag from "@/components/price-tag";\nimport CartDrawer');
swap("const [active, setActive] = useState(0);", "const [active, setActive] = useState(0);\n  const [showAll, setShowAll] = useState(false);");
swap("const lineTotal =", `const priceOf = (p: Product, v = p.variants.find((x) => x.is_available) ?? null, a: Product["add_ons"] = [], qty = 1) => {
    const line: CartLine = { key: "", product: p, variant: v, addOns: a, removed: [], note: "", quantity: qty };
    return { was: unitPrice(line) * qty, now: (unitPrice(line) - lineDiscount(line)) * qty };
  };
  const lineTotal =`);

// شاشة الوجبة: صورة كبيرة والتالية خلفها
cut(s.lastIndexOf("<div", at('className="product-stage')), at('<div className="min-w-0">'), `<div
                className="product-stage relative h-[300px] overflow-hidden sm:h-[470px]"
                onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
                onTouchEnd={(e) => {
                  if (touchX.current === null) return;
                  const dx = e.changedTouches[0].clientX - touchX.current;
                  if (Math.abs(dx) > 45) move((dx < 0) === isAr ? -1 : 1);
                  touchX.current = null;
                }}
              >
                {filtered.map((p, i) => {
                  const offset = i - active;
                  if (offset < 0 || offset > 2) return null;
                  return (
                    <motion.div
                      key={p.id}
                      className="absolute inset-y-2 start-[14%] flex w-[72%] items-center justify-center"
                      initial={false}
                      animate={{ x: offset * (isAr ? -70 : 70), scale: 1 - offset * 0.22, opacity: 1 - offset * 0.4 }}
                      style={{ zIndex: 10 - offset }}
                      transition={{ duration: reduced ? 0 : 0.4 }}
                      onClick={() => offset && setActive(i)}
                    >
                      {p.image_url ? (
                        <img src={p.image_url} alt={name(p)} className="h-full w-full object-contain drop-shadow-xl" />
                      ) : (
                        <span className="grid aspect-square h-4/5 place-items-center rounded-full bg-[#C40001] shadow-xl">
                          <img src="/brand/broasted-icon-cream.png" alt={name(p)} className="w-3/5 object-contain" />
                        </span>
                      )}
                    </motion.div>
                  );
                })}
                <button onClick={() => move(-1)} disabled={active === 0} aria-label={isAr ? "الوجبة السابقة" : "Previous meal"} className="menu-arrow absolute start-0 top-1/2 z-20 rounded-full disabled:opacity-30">
                  <ChevronRight />
                </button>
                <button onClick={() => move(1)} disabled={active === filtered.length - 1} aria-label={isAr ? "الوجبة التالية" : "Next meal"} className="menu-arrow absolute end-0 top-1/2 z-20 rounded-full disabled:opacity-30">
                  <ChevronLeft />
                </button>
              </div>
              `);

const priceStart = at('<p className="mt-5 text-3xl font-extrabold text-[#FEB518]">');
cut(priceStart, at("</p>", priceStart) + 4, '<p className="mt-4"><PriceTag price={priceOf(current)} money={money} ar={isAr} big /></p>');
swap('leading-8 text-[#E9EAE4]/90', 'leading-8 text-[#271b17]');
swap("<b>{money(v.price_minor)}</b>", "<PriceTag price={priceOf(custom, v)} money={money} ar={isAr} />");
const sum = at('<b className="text-xl text-[#C40001]">');
cut(sum, at("</b>", sum) + 4, `<PriceTag big money={money} ar={isAr} price={priceOf(custom, custom.variants.find((v) => v.id === variant) ?? null, custom.add_ons.filter((a) => addons.includes(a.id)), quantity)} />`);

const cat = at("className={`shrink-0 rounded-full px-5");
cut(cat, at("`}", cat) + 2, 'className={`shrink-0 rounded-full px-5 py-2 text-sm font-bold ${category === c.id ? "bg-[#C40001] text-white" : "border border-[#271b17]/25 bg-white text-[#271b17]"}`}');
swap('<div className="menu-categories', `<button onClick={() => setShowAll((v) => !v)} aria-pressed={showAll} className="mb-3 rounded-full border-2 border-[#C40001] px-5 py-2 font-bold text-[#C40001]">
          {showAll ? (isAr ? "عرض وجبة وجبة" : "One at a time") : (isAr ? "عرض الكل" : "View all")}
        </button>
        <div className="menu-categories`);
if (!/\) : \(\s*<>/.test(s)) throw new Error("لم أجد موضع القائمة — لم يتغير أي ملف");
s = s.replace(/\) : \(\s*<>/, () => ") : showAll ? (\n          <MenuList products={filtered} ar={isAr} money={money} priceOf={(p) => priceOf(p)} onPick={openCustomize} />\n        ) : (\n          <>");

// أزرار الطلب صفراء بنص داكن
swap("rounded-full bg-[#C40001] px-6 py-3 font-bold text-white", "rounded-full bg-[#FEB518] px-6 py-3 font-bold text-[#271b17]");
swap("mt-5 w-full rounded-full bg-[#C40001] py-4 font-bold text-white", "mt-5 w-full rounded-full bg-[#FEB518] py-4 font-bold text-[#271b17]");
s = s.replace("bg-[#FEB518] px-7 py-4 font-head text-lg font-extrabold text-[#C40001]", "bg-[#FEB518] px-7 py-4 font-head text-lg font-extrabold text-[#271b17]");
// لا نص أصفر صغير على الأحمر
swap("hero-reveal hero-reveal-1 mx-auto flex", "hero-reveal hero-reveal-1 text-white mx-auto flex");
drawer = drawer.replace("bg-[#C40001] px-4 py-3 font-bold text-white", "bg-[#FEB518] px-4 py-3 font-bold text-[#271b17]");

// لون خلفية واحد
const unify = (t) => t.replace(/#E9EAE4|#F8F6F0/gi, "var(--surface)");
s = unify(s);
const a = css.indexOf("/* Broasted menu interaction"), b = css.indexOf("/* Smooth curved transition");
if (a < 0 || b < 0) throw new Error("لم أجد قسم المنيو في globals.css — لم يتغير أي ملف");
css = css.slice(0, a) + `/* Broasted menu */
.menu-experience { padding-block: 2rem; }
.menu-experience .menu-arrow { display: grid; width: 46px; height: 46px; place-items: center; background: #C40001; color: #fff; }
.menu-experience :is(button, input):focus-visible { outline: 3px solid #C40001; outline-offset: 3px; }

` + css.slice(b);
css = unify(css).replace(":root{", ":root{--surface:#FFF4DC; /* للتراجع ضع E9EAE4 مع علامة # */");

writeFileSync("components/menu-app.tsx", s);
writeFileSync("components/cart-drawer.tsx", drawer);
writeFileSync("app/globals.css", css);
if (existsSync("app/admin/page.tsx")) writeFileSync("app/admin/page.tsx", unify(read("app/admin/page.tsx")));
console.log("تم تطبيق المرحلة 2");
