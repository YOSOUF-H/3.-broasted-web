import { useEffect, useRef, useState } from "react";
import type { CartLine, Product } from "./types";

const CART_KEY = "broasted-cart";
const ORDER_KEY = "broasted-last-order";
export type LastOrder = { number: string; url: string; signature: string; total: number };

/** يحدّث أسعار السلة من المنتجات الحالية ويحذف غير المتوفر. */
export function reconcileCart(lines: CartLine[], products: Product[]) {
  const dropped: { ar: string; en: string }[] = [];
  const drop = (x: { name_ar: string; name_en: string }) => void dropped.push({ ar: x.name_ar, en: x.name_en });
  const cart = lines.flatMap((line) => {
    const product = products.find((p) => p.id === line.product.id && p.is_available);
    const variant = line.variant ? product?.variants.find((v) => v.id === line.variant!.id && v.is_available) : null;
    if (!product || (line.variant && !variant)) { drop(line.product); return []; }
    const addOns = line.addOns.flatMap((old) => {
      const fresh = product.add_ons.find((a) => a.id === old.id && a.is_available);
      if (!fresh) drop(old);
      return fresh ? [fresh] : [];
    });
    return [{ ...line, product, variant: variant ?? null, addOns }];
  });
  return { cart, dropped };
}

export const cartSignature = (cart: CartLine[]) =>
  JSON.stringify(cart.map((l) => [l.product.id, l.variant?.id ?? null, l.addOns.map((a) => a.id).sort(), l.quantity, l.note, l.removed]).map((x) => JSON.stringify(x)).sort());

export const toLatinDigits = (s: string) =>
  s.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf));
export const isValidPhone = (s: string) => /^\+?\d{9,15}$/.test(toLatinDigits(s).replace(/[\s()-]/g, ""));

const read = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; }
};
const write = (key: string, value: unknown) => {
  try { value ? localStorage.setItem(key, JSON.stringify(value)) : localStorage.removeItem(key); } catch {}
};

export function useCart(products: Product[], onDropped: (d: { ar: string; en: string }[]) => void) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [order, setOrderState] = useState<LastOrder | null>(null);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    let saved = read<CartLine[]>(CART_KEY, []);
    if (!Array.isArray(saved)) saved = [];
    // قائمة فارغة تعني غالباً فشل التحميل، فلا نمسح السلة
    if (products.length) {
      try {
        const result = reconcileCart(saved, products);
        saved = result.cart;
        if (result.dropped.length) onDropped(result.dropped);
      } catch { saved = []; }
    }
    setCart(saved);
    setOrderState(read<LastOrder | null>(ORDER_KEY, null));
    setReady(true);
  }, [products, onDropped]);
  useEffect(() => { if (ready) write(CART_KEY, cart); }, [cart, ready]);
  const setOrder = (next: LastOrder | null) => { write(ORDER_KEY, next); setOrderState(next); };
  return { cart, setCart, order, setOrder };
}
