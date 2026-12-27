"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  ShoppingBag,
  Plus,
  Minus,
  X,
  Flame,
  Languages,
  MapPin,
  Clock,
  Trash2,
} from "lucide-react";
import type { Category, Product, CartLine, Locale } from "@/lib/types";
import MenuList from "@/components/menu-list";
import PriceTag from "@/components/price-tag";
import { useDialog } from "@/lib/use-dialog";
import CartDrawer from "@/components/cart-drawer";
import { useCart } from "@/lib/cart";
import { money as formatMoney, unitPrice } from "@/lib/types";

function TypewriterText({ text, className = "" }: { text: string; className?: string }) {
  return <span className={className}>{text}</span>;
}

export default function MenuApp({
  products = [],
  categories = [],
  settings,
  offers = [],
}: {
  products?: Product[];
  categories?: Category[];
  offers?: {
    id: string;
    product_id: string | null;
    discount_type: "percent" | "fixed";
    discount_value: number;
    starts_at: string;
    ends_at: string;
    created_at?: string;
  }[];
  settings?: {
    name_ar?: string;
    name_en?: string;
    whatsapp_number?: string;
    address_ar?: string;
    address_en?: string;
    currency?: string;
    opening_hours?: Record<string, unknown>;
  };
}) {
  const [locale, setLocale] = useState<Locale>("ar");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [showAll, setShowAll] = useState(false);
  
  const [custom, setCustom] = useState<Product | null>(null);
  const [variant, setVariant] = useState<string>("");
  const [addons, setAddons] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  
  const [notice, setNotice] = useState("");
  const reduced = useReducedMotion();
  const touchX = useRef<number | null>(null);
  const isAr = locale === "ar";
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
    .map(([k, v]) => `${k}: ${v}`).join(" · ");
  const modalRef = useDialog(!!custom, () => setCustom(null));
  const money = (minor: number) =>
    formatMoney(minor, settings?.currency || "ILS", isAr ? "ar-PS" : "en-US");
  const onDropped = useCallback((d: { ar: string; en: string }[]) => {
    let en = false;
    try { en = localStorage.getItem("broasted-locale") === "en"; } catch {}
    setNotice(en ? `Removed (unavailable): ${d.map((x) => x.en).join(", ")}` : `أُزيل من سلتك لعدم توفره: ${d.map((x) => x.ar).join("، ")}`);
    setTimeout(() => setNotice(""), 8000);
  }, []);
  const { cart, setCart, order, setOrder } = useCart(products, onDropped);
  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          (category === "all" || p.category_id === category) &&
          (!query ||
            `${p.name_ar} ${p.name_en}`
              .toLowerCase()
              .includes(query.toLowerCase())),
      ),
    [products, category, query],
  );
  useEffect(() => {
    setActive(0);
  }, [category, query]);
  const current = filtered[active] || filtered[0]!;
  const lineDiscount = (line: CartLine) => {
    const offer = offers
      .filter((o) => o.product_id === line.product.id)
      .sort(
        (a, b) =>
          (a.discount_type === "percent" ? 1 : 0) -
            (b.discount_type === "percent" ? 1 : 0) ||
          a.created_at?.localeCompare?.(b.created_at || "") ||
          0,
      )
      .at(-1);
    const price = unitPrice(line);
    if (!offer) return 0;
    return Math.min(
      price,
      offer.discount_type === "percent"
        ? Math.floor((price * offer.discount_value) / 100)
        : offer.discount_value,
    );
  };
  const priceOf = (p: Product, v = p.variants.find((x) => x.is_available) ?? null, a: Product["add_ons"] = [], qty = 1) => {
    const line: CartLine = { key: "", product: p, variant: v, addOns: a, removed: [], note: "", quantity: qty };
    return { was: unitPrice(line) * qty, now: (unitPrice(line) - lineDiscount(line)) * qty };
  };
  const lineTotal = (line: CartLine) =>
    Math.max(0, unitPrice(line) - lineDiscount(line)) * line.quantity;
  const total = cart.reduce((sum, line) => sum + lineTotal(line), 0);
  const count = cart.reduce((n, l) => n + l.quantity, 0);
  const name = (p: Product) => (isAr ? p.name_ar : p.name_en);
  const desc = (p: Product) => (isAr ? p.description_ar : p.description_en);
  const move = (d: number) =>
    setActive((i) => Math.max(0, Math.min(filtered.length - 1, i + d)));
  const openCustomize = (p: Product) => {
    setCustom(p);
    setVariant(p.variants.find((v) => v.is_available)?.id || "");
    setAddons([]);
    setQuantity(1);
    setNote("");
  };
  const addCustom = () => {
    if (!custom) return;
    const v = custom.variants.find((x) => x.id === variant) || null;
    const a = custom.add_ons.filter((x) => addons.includes(x.id));
    const line: CartLine = {
      key: crypto.randomUUID(),
      product: custom,
      variant: v,
      addOns: a,
      removed: [],
      note,
      quantity,
    };
    setCart((c) => [...c, line]);
    setCustom(null);
    setNotice(isAr ? "أُضيفت الوجبة إلى طلبك" : "Added to your order");
    setTimeout(() => setNotice(""), 2200);
  };
  return (
    <main dir={isAr ? "rtl" : "ltr"} className="public-menu min-h-screen pb-28">
      <header className="hero-section brand-pattern relative overflow-hidden px-5 pb-16 pt-5 text-center text-[#FEB518]">
        <div className="text-white mx-auto flex max-w-6xl items-center justify-between">
          <button
            onClick={() => setLocale(isAr ? "en" : "ar")}
            className="flex items-center gap-2 rounded-full border border-[#FEB518]/50 px-3 py-2 text-sm"
          >
            <Languages size={17} />
            {isAr ? "English" : "العربية"}
          </button>
          <span className="text-xs font-bold tracking-widest">
            <TypewriterText text={`${settings?.name_en || "BROASTED"} • KHAN YOUNIS`} />
          </span>
          <span className="w-16" aria-hidden="true" />
        </div>
        <div className="hero-reveal hero-reveal-2 hero-brand-lockup mx-auto mt-7 flex flex-col items-center" aria-label="بروستد Broasted">
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            <TypewriterText text="بروستد" className="hero-brand-ar font-head text-6xl font-extrabold leading-none sm:text-7xl" />
            <img
              src="/brand/broasted-icon-cream.png"
              alt=""
              className="hero-brand-rooster h-20 w-20 object-contain sm:h-24 sm:w-24"
            />
          </div>
          <span className="hero-brand-en mt-1 text-3xl font-extrabold italic sm:text-4xl">Broasted</span>
        </div>
        <p className="font-head mt-2 text-3xl font-extrabold">
          <TypewriterText text={isAr ? "قائمتنا، على ذوقك" : "Your cravings, your choice"} />
        </p>
        <p className="mt-2 text-sm text-[#fff0c8]">
          <TypewriterText text={isAr ? "اختَر وجبتك واستمتع بالطعم المقرمش" : "Choose your meal and enjoy the crunch"} />
        </p>
        <a
          href="#menu"
          className="mt-6 inline-flex rounded-full bg-[#FEB518] px-8 py-3 font-head text-lg font-bold text-[#C40001] shadow-lg"
        >
          <TypewriterText text={isAr ? "ابدأ الطلب" : "Start order"} /> {isAr ? <ChevronLeft className="ms-2" /> : <ChevronRight className="ms-2" />}
        </a>
      </header>
      <section className="mx-auto max-w-6xl px-4 pt-7">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="text-[#C40001]" size={18} />
            <span>
              {isAr
                ? settings?.address_ar ||
                  "مواصي خانيونس — شمال مفترق شارع خمسة، مقابل كافيه نايس"
                : settings?.address_en || "Mawasi, Khan Younis"}
            </span>
          </div>
          {hours && (
            <div className="flex items-center gap-2 text-sm">
              <Clock className="shrink-0 text-[#C40001]" size={18} />
              <span>{hours}</span>
            </div>
          )}
          <a
            className="col-span-2 text-sm font-bold text-[#C40001] sm:col-span-1 sm:text-end"
            href={`https://wa.me/${(settings?.whatsapp_number || "970567335626").replace(/\D/g, "")}`}
          >
            {settings?.whatsapp_number || "0567335626"}
          </a>
        </div>
      </section>
      <section id="menu" className="menu-experience mx-auto max-w-6xl px-4 py-7 sm:px-7 sm:py-9">
        <div className="menu-heading mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#C40001]">
              THE MENU
            </p>
            <h1 className="font-head text-3xl font-extrabold">
              {isAr ? "اكتشف القائمة" : "Explore the menu"}
            </h1>
          </div>
          <label className="flex w-full items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 sm:w-64">
            <Search size={18} className="text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={isAr ? "بحث" : "Search"}
              placeholder={isAr ? "ابحث عن وجبتك" : "Search meals"}
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>
        </div>
        <button onClick={() => setShowAll((v) => !v)} aria-pressed={showAll} className="mb-3 rounded-full border-2 border-[#C40001] px-5 py-2 font-bold text-[#C40001]">
          {showAll ? (isAr ? "عرض وجبة وجبة" : "One at a time") : (isAr ? "عرض الكل" : "View all")}
        </button>
        <div className="menu-categories mb-7 flex gap-2 overflow-x-auto pb-2">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`shrink-0 rounded-full px-5 py-2 text-sm font-bold ${category === c.id ? "bg-[#C40001] text-white" : "border border-[#271b17]/25 bg-white text-[#271b17]"}`}
            >
              {isAr ? c.name_ar : c.name_en}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-white p-12 text-center text-stone-500">
            {isAr ? "لا توجد أصناف مطابقة" : "No matching items"}
          </div>
        ) : showAll ? (
          <MenuList products={filtered} ar={isAr} money={money} priceOf={(p) => priceOf(p)} onPick={openCustomize} />
        ) : (
          <>
            <div className="grid items-center gap-6 lg:grid-cols-[1.05fr_.95fr]">
              <div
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
                      animate={{ x: offset * (isAr ? -80 : 80), scale: 1 - offset * 0.18, opacity: 1 - offset * 0.15 }}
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
                <button onClick={() => move(-1)} disabled={active === 0} aria-label={isAr ? "الوجبة السابقة" : "Previous meal"} className="menu-arrow absolute start-0 bottom-0 z-20 rounded-full disabled:opacity-30">
                  {isAr ? <ChevronRight /> : <ChevronLeft />}
                </button>
                <button onClick={() => move(1)} disabled={active === filtered.length - 1} aria-label={isAr ? "الوجبة التالية" : "Next meal"} className="menu-arrow absolute end-0 bottom-0 z-20 rounded-full disabled:opacity-30">
                  {isAr ? <ChevronLeft /> : <ChevronRight />}
                </button>
              </div>
              <div className="min-w-0">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: reduced ? 0 : 0.22 }}
                  >
                    <div className="mb-3 flex items-center gap-2">
                      {current.is_featured && (
                        <span className="rounded-full bg-[#FEB518] px-3 py-1 text-xs font-extrabold text-[#271b17]">{isAr ? "مميز" : "Featured"}</span>
                      )}
                      {!current.is_available && (
                        <span className="rounded-full bg-red-100 px-3 py-1 text-xs text-red-700">
                          {isAr ? "نفد" : "Sold out"}
                        </span>
                      )}
                    </div>
                    <h2 className="font-head text-4xl font-extrabold">
                      {name(current)}
                    </h2>
                    <p className="mt-3 max-w-lg leading-8 text-[#271b17]">
                      {desc(current)}
                    </p>
                    <p className="mt-4"><PriceTag price={priceOf(current)} money={money} ar={isAr} big /></p>
                    <button
                      disabled={!current.is_available}
                      onClick={() => openCustomize(current)}
                      className="brand-cta mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#FEB518] px-7 py-4 font-head text-lg font-extrabold text-[#271b17] shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                    >
                      <Plus />
                      {isAr ? "خصص وأضف للطلب" : "Customize & add"}
                    </button>
                  </motion.div>
                </AnimatePresence>
                <div className="mt-7 flex gap-3 overflow-x-auto pb-2">
                  {filtered.map((p, i) => (
                    <button
                      key={p.id}
                      onClick={() => setActive(i)}
                      aria-label={name(p)}
                      aria-current={i === active}
                      className={`menu-thumb h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 transition ${i === active ? "border-[#FEB518] ring-2 ring-[#FEB518]/50 scale-105" : "border-[var(--surface)]/30 bg-[#C40001]"}`}
                    >
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-[#C40001] text-[#FEB518]">
                          <Flame />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </section>
      <footer className="brand-footer brand-pattern mt-20 px-5 pb-8 pt-14 text-center text-[#FEB518]">
        <div className="footer-inner mx-auto flex max-w-3xl flex-col items-center">
          <div className="footer-mark grid h-20 w-20 place-items-center rounded-full">
            <img src="/brand/broasted-icon-cream.png" alt="" className="h-12 w-12 object-contain" />
          </div>
          <p className="font-head mt-4 text-2xl font-extrabold tracking-wide"><TypewriterText text="بروستد • Broasted" /></p>
          <span className="footer-divider mt-4 h-1 w-16 rounded-full" />
          <p className="mt-4 max-w-xl text-sm leading-7 text-[#fff0c8]">
            {isAr
              ? settings?.address_ar || "مواصي خانيونس — شمال مفترق شارع خمسة، مقابل كافيه نايس"
              : settings?.address_en || "Mawasi, Khan Younis"}
          </p>
          <p className="mt-7 border-t border-[#FEB518]/25 pt-4 text-xs text-[var(--surface)]/75">
            © {new Date().getFullYear()} Broasted · {isAr ? "جميع الحقوق محفوظة" : "All rights reserved"}
          </p>
        </div>
      </footer>
      {count > 0 && (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 p-3 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div>
              <p className="text-xs text-stone-500">
                {count} {isAr ? "أصناف في طلبك" : "items in your order"}
              </p>
              <p className="font-head text-xl font-extrabold text-[#C40001]">
                {money(total)}
              </p>
            </div>
            <button
              onClick={() => setCartOpen(true)}
              className="flex items-center gap-2 rounded-full bg-[#FEB518] px-6 py-3 font-bold text-[#271b17]"
            >
              <ShoppingBag size={18} />
              {isAr ? "عرض الطلب" : "View order"}{" "}
              <span className="rounded-full bg-white/20 px-2">{count}</span>
            </button>
          </div>
        </div>
      )}
      <AnimatePresence>
        {custom && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCustom(null)}
          >
            <motion.div
              ref={modalRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={isAr ? "خصص وجبتك" : "Customize meal"}
              onClick={(e) => e.stopPropagation()}
              initial={{ y: 80 }}
              animate={{ y: 0 }}
              exit={{ y: 80 }}
              className="safe-bottom max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <h3 className="font-head text-2xl font-bold">
                  {isAr ? "خصص وجبتك" : "Customize meal"}
                </h3>
                <button onClick={() => setCustom(null)} aria-label={isAr ? "إغلاق" : "Close"}>
                  <X />
                </button>
              </div>
              <h4 className="mb-2 font-bold">{isAr ? "الحجم" : "Size"}</h4>
              {custom.variants.filter((v) => v.is_available).length ? (
                custom.variants
                  .filter((v) => v.is_available)
                  .map((v) => (
                    <label
                      key={v.id}
                      className="mb-2 flex items-center justify-between rounded-xl border p-3"
                    >
                      <span>
                        <input
                          type="radio"
                          name="variant"
                          checked={variant === v.id}
                          onChange={() => setVariant(v.id)}
                          className="me-2 accent-[#C40001]"
                        />
                        {isAr ? v.name_ar : v.name_en}
                      </span>
                      <PriceTag price={priceOf(custom, v)} money={money} ar={isAr} />
                    </label>
                  ))
              ) : (
                <p className="mb-4 text-sm text-stone-500">
                  {isAr ? "الحجم الافتراضي" : "Regular size"}
                </p>
              )}
              {custom.add_ons.filter((a) => a.is_available).length > 0 && (
                <>
                  <h4 className="mb-2 mt-5 font-bold">
                    {isAr ? "الإضافات" : "Add-ons"}
                  </h4>
                  {custom.add_ons
                    .filter((a) => a.is_available)
                    .map((a) => (
                      <label
                        key={a.id}
                        className="mb-2 flex items-center justify-between rounded-xl border p-3"
                      >
                        <span>
                          <input
                            type="checkbox"
                            checked={addons.includes(a.id)}
                            onChange={(e) =>
                              setAddons((old) =>
                                e.target.checked
                                  ? [...old, a.id]
                                  : old.filter((x) => x !== a.id),
                              )
                            }
                            className="me-2 accent-[#C40001]"
                          />
                          {isAr ? a.name_ar : a.name_en}
                        </span>
                        <b>
                          {a.price_minor
                            ? `+ ${money(a.price_minor)}`
                            : isAr
                              ? "مجاني"
                              : "Free"}
                        </b>
                      </label>
                    ))}
                </>
              )}
              <label className="mt-4 block text-sm font-bold">
                {isAr ? "ملاحظات للمطبخ" : "Kitchen notes"}
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={300}
                  className="mt-2 min-h-20 w-full rounded-xl border p-3 font-normal outline-[#C40001]"
                  placeholder={isAr ? "مثال: بدون مخلل" : "e.g. no pickles"}
                />
              </label>
              <div className="mt-5 flex items-center justify-between">
                <div className="flex items-center gap-4 rounded-full bg-stone-100 p-2">
                  <button
                    aria-label={isAr ? "إنقاص الكمية" : "Decrease quantity"}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    <Minus size={16} />
                  </button>
                  <b>{quantity}</b>
                  <button
                    aria-label={isAr ? "زيادة الكمية" : "Increase quantity"}
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <PriceTag big money={money} ar={isAr} price={priceOf(custom, custom.variants.find((v) => v.id === variant) ?? null, custom.add_ons.filter((a) => addons.includes(a.id)), quantity)} />
              </div>
              <button
                onClick={addCustom}
                className="mt-5 w-full rounded-full bg-[#FEB518] py-4 font-bold text-[#271b17]"
              >
                {isAr ? "إضافة إلى الطلب" : "Add to order"}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} locale={locale} cart={cart} setCart={setCart}
        order={order} setOrder={setOrder} money={money} lineTotal={lineTotal} total={total} />
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed bottom-24 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-[#271b17] px-5 py-3 text-center text-sm text-white shadow-xl"
          >
            {notice}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
