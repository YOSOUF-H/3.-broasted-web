"use client";
import { useEffect, useMemo, useRef, useState } from "react";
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
import { money as formatMoney, unitPrice } from "@/lib/types";

function TypewriterText({ text, className = "" }: { text: string; className?: string }) {
  const steps = Math.max(1, Array.from(text).length);
  return (
    <span
      aria-label={text}
      className={`hero-typewriter ${className}`}
      style={{ "--typing-steps": steps } as React.CSSProperties}
    >
      <span aria-hidden="true">{text}</span>
    </span>
  );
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
  };
}) {
  const [locale, setLocale] = useState<Locale>("ar");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [custom, setCustom] = useState<Product | null>(null);
  const [variant, setVariant] = useState<string>("");
  const [addons, setAddons] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    fulfillment_type: "delivery" as "delivery" | "pickup",
    address: "",
    note: "",
  });
  const reduced = useReducedMotion();
  const touchX = useRef<number | null>(null);
  const isAr = locale === "ar";
  const money = (minor: number) =>
    formatMoney(minor, settings?.currency || "ILS", isAr ? "ar-PS" : "en-US");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("broasted-cart");
      if (saved) setCart(JSON.parse(saved));
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem("broasted-cart", JSON.stringify(cart));
  }, [cart]);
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
  const changeQty = (key: string, d: number) =>
    setCart((c) =>
      c
        .map((l) => (l.key === key ? { ...l, quantity: l.quantity + d } : l))
        .filter((l) => l.quantity > 0),
    );

  const submitOrder = async () => {
    if (!cart.length) return;

    // فتح النافذة مباشرة عند ضغط المستخدم لتجنب حظر النوافذ المنبثقة
    const whatsappWindow = window.open("about:blank", "_blank");

    if (whatsappWindow) {
      whatsappWindow.opener = null;
      whatsappWindow.document.title = "WhatsApp";
    }

    setBusy(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          locale,
          customer,
          lines: cart.map((l) => ({
            product_id: l.product.id,
            variant_id: l.variant?.id ?? null,
            add_on_ids: l.addOns.map((a) => a.id),
            quantity: l.quantity,
            note: l.note,
            removed: l.removed,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "تعذر إنشاء الطلب");
      }

      const phone = String(data.whatsapp_number || "").replace(/\D/g, "");

      if (!phone || !data.whatsapp_message) {
        throw new Error("تعذر تجهيز بيانات التواصل عبر واتساب");
      }

      const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(data.whatsapp_message)}`;

      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.location.href = whatsappUrl;
      } else {
        window.location.assign(whatsappUrl);
      }

      setNotice(
        isAr
          ? `طلبك رقم ${data.order_number} بانتظار تأكيد المطعم`
          : `Order ${data.order_number} is awaiting restaurant confirmation`,
      );

      setCart([]);
      setCartOpen(false);
    } catch (e) {
      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.close();
      }

      setNotice(e instanceof Error ? e.message : "حدث خطأ");
    } finally {
      setBusy(false);
      setTimeout(() => setNotice(""), 5000);
    }
  };
  return (
    <main dir={isAr ? "rtl" : "ltr"} className="min-h-screen pb-28">
      <header className="hero-section brand-pattern relative overflow-hidden px-5 pb-16 pt-5 text-center text-[#FEB518]">
        <div className="hero-reveal hero-reveal-1 mx-auto flex max-w-6xl items-center justify-between">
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
          <a
            href="/admin"
            className="text-xs underline decoration-[#FEB518]/60"
          >
            {isAr ? "الإدارة" : "Admin"}
          </a>
        </div>
        <div className="hero-brand-lockup mx-auto mt-7 flex flex-col items-center" aria-label="بروستد Broasted">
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
          className="hero-reveal hero-reveal-5 mt-6 inline-flex rounded-full bg-[#FEB518] px-8 py-3 font-head text-lg font-bold text-[#C40001] shadow-lg"
        >
          <TypewriterText text={isAr ? "ابدأ الطلب" : "Start order"} /> <ChevronLeft className="ms-2" />
        </a>
      </header>
      <section className="mx-auto max-w-6xl px-4 pt-7">
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-3">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="text-[#C40001]" size={18} />
            <span>
              {isAr
                ? settings?.address_ar ||
                  "مواصي خانيونس — شمال مفترق شارع خمسة، مقابل كافيه نايس"
                : settings?.address_en || "Mawasi, Khan Younis"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Clock className="text-[#C40001]" size={18} />
            <span>
              {isAr
                ? "يرجى التواصل لمعرفة ساعات العمل"
                : "Contact us for opening hours"}
            </span>
          </div>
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
              placeholder={isAr ? "ابحث عن وجبتك" : "Search meals"}
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>
        </div>
        <div className="menu-categories mb-7 flex gap-2 overflow-x-auto pb-2">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`shrink-0 rounded-full px-5 py-2 text-sm font-bold transition ${category === c.id ? "bg-[#FEB518] text-[#C40001] shadow-md" : "border border-[#E9EAE4]/40 bg-[#E9EAE4]/10 text-[#E9EAE4] hover:bg-[#FEB518]/20"}`}
            >
              {isAr ? c.name_ar : c.name_en}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-white p-12 text-center text-stone-500">
            {isAr ? "لا توجد أصناف مطابقة" : "No matching items"}
          </div>
        ) : (
          <>
            <div className="grid items-center gap-6 lg:grid-cols-[1.05fr_.95fr]">
              <div
                className="product-stage relative flex min-h-[330px] items-center justify-center overflow-hidden rounded-[2rem] bg-[#FEB518] p-5 sm:min-h-[470px]"
                onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
                onTouchEnd={(e) => {
                  if (touchX.current !== null) {
                    const dx = e.changedTouches[0].clientX - touchX.current;
                    if (Math.abs(dx) > 45) move(dx < 0 ? 1 : -1);
                    touchX.current = null;
                  }
                }}
              >
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage:
                      "url(/brand/broasted-pattern-tile-red-transparent.webp)",
                    backgroundSize: "280px",
                  }}
                />
                {filtered.map((p, i) => {
                  const offset = i - active;
                  if (Math.abs(offset) > 2) return null;
                  return (
                    <motion.div
                      key={p.id}
                      className="product-card absolute flex h-[82%] w-[75%] items-center justify-center rounded-[2rem] bg-[#E9EAE4] p-3 shadow-xl"
                      animate={{
                        x: offset * 75,
                        y: Math.abs(offset) * 12,
                        scale:
                          offset === 0
                            ? 1
                            : Math.max(0.72, 1 - Math.abs(offset) * 0.12),
                        opacity:
                          offset === 0
                            ? 1
                            : Math.max(0.12, 0.48 - Math.abs(offset) * 0.15),
                        rotateY: offset * (isAr ? -8 : 8),
                        zIndex: 10 - Math.abs(offset),
                      }}
                      transition={{
                        duration: reduced ? 0 : 0.55,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      onClick={() => offset !== 0 && setActive(i)}
                    >
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          alt={name(p)}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl bg-[#fff9e9] text-[#C40001]">
                          <img
                            src="/brand/broasted-icon-cream.png"
                            className="mb-3 h-24 w-24 rounded-full bg-[#C40001] p-3"
                          />
                          <span className="font-head text-xl font-bold">
                            {name(p)}
                          </span>
                          <span className="mt-1 text-xs text-stone-500">
                            {isAr
                              ? "أضف صورة الوجبة من لوحة التحكم"
                              : "Upload a meal photo in admin"}
                          </span>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
                <button
                  onClick={() => move(-1)}
                  disabled={active === 0}
                  className="menu-arrow absolute start-3 top-1/2 z-20 rounded-full bg-[#C40001] p-3 text-[#E9EAE4] shadow-lg disabled:opacity-30"
                >
                  <ChevronRight />
                </button>
                <button
                  onClick={() => move(1)}
                  disabled={active === filtered.length - 1}
                  className="menu-arrow absolute end-3 top-1/2 z-20 rounded-full bg-[#C40001] p-3 text-[#E9EAE4] shadow-lg disabled:opacity-30"
                >
                  <ChevronLeft />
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
                      <span className="rounded-full bg-[#FEB518] px-3 py-1 text-xs font-extrabold text-[#C40001]">
                        {current.is_featured
                          ? isAr
                            ? "الأكثر طلبًا"
                            : "Popular"
                          : isAr
                            ? "طازج يوميًا"
                            : "Fresh daily"}
                      </span>
                      {!current.is_available && (
                        <span className="rounded-full bg-red-100 px-3 py-1 text-xs text-red-700">
                          {isAr ? "نفد" : "Sold out"}
                        </span>
                      )}
                    </div>
                    <h2 className="font-head text-4xl font-extrabold">
                      {name(current)}
                    </h2>
                    <p className="mt-3 max-w-lg leading-8 text-[#E9EAE4]/90">
                      {desc(current)}
                    </p>
                    <p className="mt-5 text-3xl font-extrabold text-[#FEB518]">
                      {money(
                        current.variants.find((v) => v.is_available)
                          ?.price_minor ?? current.base_price_minor,
                      )}
                    </p>
                    <button
                      disabled={!current.is_available}
                      onClick={() => openCustomize(current)}
                      className="brand-cta mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#FEB518] px-7 py-4 font-head text-lg font-extrabold text-[#C40001] shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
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
                      className={`menu-thumb h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 transition ${i === active ? "border-[#FEB518] ring-2 ring-[#FEB518]/50 scale-105" : "border-[#E9EAE4]/30 bg-[#C40001]"}`}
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
          <p className="mt-7 border-t border-[#FEB518]/25 pt-4 text-xs text-[#E9EAE4]/75">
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
              className="flex items-center gap-2 rounded-full bg-[#C40001] px-6 py-3 font-bold text-white"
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
                <button onClick={() => setCustom(null)}>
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
                      <b>{money(v.price_minor)}</b>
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
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    <Minus size={16} />
                  </button>
                  <b>{quantity}</b>
                  <button
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <b className="text-xl text-[#C40001]">
                  {money(
                    ((custom.variants.find((v) => v.id === variant)
                      ?.price_minor ?? custom.base_price_minor) +
                      custom.add_ons
                        .filter((a) => addons.includes(a.id))
                        .reduce((s, a) => s + a.price_minor, 0)) *
                      quantity,
                  )}
                </b>
              </div>
              <button
                onClick={addCustom}
                className="mt-5 w-full rounded-full bg-[#C40001] py-4 font-bold text-white"
              >
                {isAr ? "إضافة إلى الطلب" : "Add to order"}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {cartOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex justify-end bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
          >
            <motion.div
              onClick={(e) => e.stopPropagation()}
              initial={{ x: isAr ? "100%" : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: isAr ? "100%" : "-100%" }}
              className="safe-bottom flex h-full w-full max-w-md flex-col bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-head text-2xl font-bold">
                  {isAr ? "طلبك" : "Your order"}
                </h3>
                <button onClick={() => setCartOpen(false)}>
                  <X />
                </button>
              </div>
              <div className="mt-5 flex-1 space-y-3 overflow-y-auto">
                {cart.map((l) => (
                  <div key={l.key} className="rounded-2xl border p-4">
                    <div className="flex justify-between gap-2">
                      <b>{name(l.product)}</b>
                      <button
                        onClick={() =>
                          setCart((c) => c.filter((x) => x.key !== l.key))
                        }
                        className="text-red-600"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {l.variant
                        ? isAr
                          ? l.variant.name_ar
                          : l.variant.name_en
                        : ""}{" "}
                      {l.addOns
                        .map((a) => (isAr ? a.name_ar : a.name_en))
                        .join("، ")}
                    </p>
                    {l.note && <p className="mt-1 text-xs">{l.note}</p>}
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-3 rounded-full bg-stone-100 px-3 py-1">
                        <button onClick={() => changeQty(l.key, -1)}>
                          <Minus size={14} />
                        </button>
                        <b>{l.quantity}</b>
                        <button onClick={() => changeQty(l.key, 1)}>
                          <Plus size={14} />
                        </button>
                      </div>
                      <b>{money(lineTotal(l))}</b>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t pt-4">
                <div className="mb-3 space-y-2">
                  <h4 className="font-bold">
                    {isAr ? "بيانات استلام الطلب" : "Order details"}
                  </h4>
                  <input
                    value={customer.name}
                    onChange={(e) =>
                      setCustomer({ ...customer, name: e.target.value })
                    }
                    placeholder={isAr ? "اسمك الكامل" : "Your full name"}
                    className="w-full rounded-xl border p-3 text-sm"
                  />
                  <input
                    type="tel"
                    value={customer.phone}
                    onChange={(e) =>
                      setCustomer({ ...customer, phone: e.target.value })
                    }
                    placeholder={isAr ? "رقم الهاتف" : "Phone number"}
                    className="w-full rounded-xl border p-3 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCustomer({
                          ...customer,
                          fulfillment_type: "delivery",
                        })
                      }
                      className={`rounded-xl border p-2 text-sm font-bold ${customer.fulfillment_type === "delivery" ? "border-[#C40001] bg-red-50 text-[#C40001]" : ""}`}
                    >
                      {isAr ? "توصيل" : "Delivery"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCustomer({ ...customer, fulfillment_type: "pickup" })
                      }
                      className={`rounded-xl border p-2 text-sm font-bold ${customer.fulfillment_type === "pickup" ? "border-[#C40001] bg-red-50 text-[#C40001]" : ""}`}
                    >
                      {isAr ? "استلام من المطعم" : "Pickup"}
                    </button>
                  </div>
                  {customer.fulfillment_type === "delivery" && (
                    <input
                      required
                      value={customer.address}
                      onChange={(e) =>
                        setCustomer({ ...customer, address: e.target.value })
                      }
                      placeholder={
                        isAr ? "عنوان التوصيل بالتفصيل" : "Delivery address"
                      }
                      className="w-full rounded-xl border p-3 text-sm"
                    />
                  )}
                  <textarea
                    value={customer.note}
                    onChange={(e) =>
                      setCustomer({ ...customer, note: e.target.value })
                    }
                    placeholder={
                      isAr
                        ? "ملاحظة إضافية (اختياري)"
                        : "Additional note (optional)"
                    }
                    className="w-full rounded-xl border p-3 text-sm"
                  />
                </div>
                <div className="mb-4 flex justify-between text-lg font-bold">
                  <span>{isAr ? "الإجمالي" : "Total"}</span>
                  <span className="text-[#C40001]">{money(total)}</span>
                </div>
                <button
                  disabled={
                    busy ||
                    !cart.length ||
                    (customer.fulfillment_type === "delivery" &&
                      customer.address.trim().length < 5)
                  }
                  onClick={submitOrder}
                  className="w-full rounded-full bg-[#C40001] py-4 font-bold text-white disabled:opacity-50"
                >
                  {busy
                    ? isAr
                      ? "جارٍ تجهيز الطلب..."
                      : "Preparing..."
                    : isAr
                      ? "تأكيد الطلب عبر واتساب"
                      : "Confirm via WhatsApp"}
                </button>
                <button
                  onClick={() => setCartOpen(false)}
                  className="mt-3 w-full rounded-full border py-3 font-bold"
                >
                  {isAr ? "إضافة المزيد" : "Add more"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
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
