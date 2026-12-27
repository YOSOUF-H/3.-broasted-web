"use client";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2, X } from "lucide-react";
import type { CartLine, Locale } from "@/lib/types";
import { useDialog } from "@/lib/use-dialog";
import { clearRequestId, withRequestId } from "@/lib/request-id";
import { cartSignature, isValidPhone, toLatinDigits, type LastOrder } from "@/lib/cart";

type Props = {
  open: boolean; onClose: () => void; locale: Locale;
  cart: CartLine[]; setCart: Dispatch<SetStateAction<CartLine[]>>;
  order: LastOrder | null; setOrder: (o: LastOrder | null) => void;
  money: (minor: number) => string; lineTotal: (l: CartLine) => number; total: number;
};

export default function CartDrawer({ open, onClose, locale, cart, setCart, order, setOrder, money, lineTotal, total }: Props) {
  const ar = locale === "ar";
  const t = (a: string, e: string) => (ar ? a : e);
  const dialogRef = useDialog(open, onClose);
  const [customer, setCustomer] = useState({ name: "", phone: "", fulfillment_type: "delivery" as "delivery" | "pickup", address: "", note: "" });
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [tried, setTried] = useState(false);
  const [undo, setUndo] = useState<{ line: CartLine; index: number } | null>(null);
  useEffect(() => {
    if (!undo) return;
    const id = setTimeout(() => setUndo(null), 8000);
    return () => clearTimeout(id);
  }, [undo]);

  const delivery = customer.fulfillment_type === "delivery";
  const phoneError = delivery && !isValidPhone(customer.phone) ? t("أدخل رقم هاتف صحيحاً (9 أرقام على الأقل) للتوصيل", "Enter a valid phone number (at least 9 digits) for delivery") : "";
  const addressError = delivery && customer.address.trim().length < 5 ? t("أدخل عنوان التوصيل بالتفصيل", "Enter your delivery address") : "";
  const pending = !!order && order.signature === cartSignature(cart);

  const remove = (line: CartLine) => {
    setUndo({ line, index: cart.indexOf(line) });
    setCart((c) => c.filter((x) => x.key !== line.key));
  };
  const restore = () => {
    if (!undo) return;
    setCart((c) => [...c.slice(0, undo.index), undo.line, ...c.slice(undo.index)]);
    setUndo(null);
  };
  const changeQty = (line: CartLine, d: number) => {
    const quantity = line.quantity + d;
    if (quantity < 1) return remove(line);
    setCart((c) => c.map((x) => (x.key === line.key ? { ...x, quantity: Math.min(20, quantity) } : x)));
  };
  const sent = () => { clearRequestId(); setCart([]); setOrder(null); setTried(false); onClose(); };

  const submit = async () => {
    setTried(true);
    setError("");
    if (lock.current || pending || !cart.length || phoneError || addressError) return;
    lock.current = true;
    // تُفتح النافذة مع ضغطة المستخدم حتى لا يحظرها المتصفح
    const win = window.open("about:blank", "_blank");
    if (win) win.opener = null;
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: withRequestId({
          locale,
          customer: { ...customer, phone: toLatinDigits(customer.phone) },
          lines: cart.map((l) => ({ product_id: l.product.id, variant_id: l.variant?.id ?? null, add_on_ids: l.addOns.map((a) => a.id), quantity: l.quantity, note: l.note, removed: l.removed })),
        }),
      });
      const data = await res.json();
      if (res.status === 429) {
        win?.close();
        setError(t("وصلتنا طلبات كثيرة خلال وقت قصير. انتظر 10 دقائق أو تواصل مع المطعم.", "Too many orders in a short time. Wait 10 minutes or contact the restaurant."));
        return;
      }
      const phone = String(data.whatsapp_number || "").replace(/\D/g, "");
      if (!res.ok || !phone || !data.whatsapp_message) throw new Error(data.error);
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(data.whatsapp_message)}`;
      setOrder({ number: String(data.order_number), url, signature: cartSignature(cart), total: data.total_minor });
      if (win && !win.closed) win.location.href = url;
    } catch {
      win?.close();
      setError(t("تعذر إنشاء الطلب. تحقق من الاتصال وتوفر الأصناف ثم حاول مجدداً.", "Could not create the order. Check your connection and item availability, then try again."));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const field = "w-full rounded-xl border p-3 text-base";
  const icon = "grid size-11 shrink-0 place-items-center rounded-full";
  const primary = "flex w-full items-center justify-center rounded-full bg-[#FEB518] px-4 py-3 font-bold text-[#271b17] disabled:opacity-50";
  const set = (key: "name" | "phone" | "address" | "note") => (e: { target: { value: string } }) => setCustomer((c) => ({ ...c, [key]: e.target.value }));

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex justify-end bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t("طلبك", "Your order")} onClick={(e) => e.stopPropagation()}
            initial={{ x: ar ? "-100%" : "100%" }} animate={{ x: 0 }} exit={{ x: ar ? "-100%" : "100%" }}
            className="flex h-dvh w-full max-w-md flex-col bg-white text-[#271b17]">
            <div className="flex items-center justify-between border-b px-4 py-2">
              <h3 className="font-head text-2xl font-bold">{t("طلبك", "Your order")}</h3>
              <button onClick={onClose} className={icon} aria-label={t("إغلاق", "Close")}><X /></button>
            </div>

            {pending ? (
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5 text-center">
                <p className="text-sm">{t("رقم الطلب", "Order number")}</p>
                <p className="font-head text-5xl font-extrabold text-[#C40001]">{order.number}</p>
                <p className="font-bold">{money(order.total)}</p>
                <p role="alert" className="rounded-xl border-2 border-[#C40001] p-3 font-bold">
                  {t("لا يصل طلبك إلى المطعم إلا بعد إرسال الرسالة في واتساب.", "The restaurant only receives your order after you send the WhatsApp message.")}
                </p>
                <a href={order.url} target="_blank" rel="noopener noreferrer" className={primary}>{t("فتح واتساب مجدداً", "Open WhatsApp again")}</a>
                <button onClick={sent} className="w-full rounded-full border-2 border-[#271b17] py-3 font-bold">{t("أرسلت الرسالة", "I sent the message")}</button>
              </div>
            ) : (
              <>
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
                  {!cart.length && <p className="py-6 text-center">{t("سلتك فارغة", "Your cart is empty")}</p>}
                  {cart.map((l) => (
                    <div key={l.key} className="rounded-2xl border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <b>{ar ? l.product.name_ar : l.product.name_en}</b>
                        <button onClick={() => remove(l)} className={`${icon} text-[#C40001]`} aria-label={t("حذف الصنف", "Remove item")}><Trash2 size={18} /></button>
                      </div>
                      <p className="text-sm text-stone-600">{[l.variant, ...l.addOns].map((x) => x && (ar ? x.name_ar : x.name_en)).filter(Boolean).join(ar ? "، " : ", ")}</p>
                      {l.note && <p className="text-sm">{l.note}</p>}
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-1 rounded-full bg-stone-100">
                          <button onClick={() => changeQty(l, -1)} className={icon} aria-label={t("إنقاص الكمية", "Decrease quantity")}><Minus size={16} /></button>
                          <b className="min-w-6 text-center">{l.quantity}</b>
                          <button onClick={() => changeQty(l, 1)} className={icon} aria-label={t("زيادة الكمية", "Increase quantity")}><Plus size={16} /></button>
                        </div>
                        <b>{money(lineTotal(l))}</b>
                      </div>
                    </div>
                  ))}
                  {cart.length > 0 && (
                    <div className="space-y-2 border-t pt-3">
                      <h4 className="font-bold">{t("بيانات استلام الطلب", "Order details")}</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {(["delivery", "pickup"] as const).map((type) => (
                          <button key={type} aria-pressed={customer.fulfillment_type === type} onClick={() => setCustomer({ ...customer, fulfillment_type: type })}
                            className={`rounded-xl border p-3 font-bold ${customer.fulfillment_type === type ? "border-[#C40001] bg-red-50 text-[#C40001]" : ""}`}>
                            {type === "delivery" ? t("توصيل", "Delivery") : t("استلام من المطعم", "Pickup")}
                          </button>
                        ))}
                      </div>
                      <input className={field} autoComplete="name" maxLength={100} value={customer.name} onChange={set("name")} aria-label={t("الاسم", "Name")} placeholder={t("اسمك (اختياري)", "Your name (optional)")} />
                      <input className={field} type="tel" inputMode="tel" autoComplete="tel" maxLength={25} value={customer.phone} onChange={set("phone")} required={delivery} aria-invalid={tried && !!phoneError}
                        aria-label={t("رقم الهاتف", "Phone number")} placeholder={delivery ? t("رقم الهاتف (مطلوب)", "Phone number (required)") : t("رقم الهاتف (اختياري)", "Phone number (optional)")} />
                      {tried && phoneError && <p role="alert" className="text-sm font-bold text-[#C40001]">{phoneError}</p>}
                      {delivery && <input className={field} autoComplete="street-address" maxLength={300} value={customer.address} onChange={set("address")} aria-invalid={tried && !!addressError} aria-label={t("عنوان التوصيل", "Delivery address")} placeholder={t("عنوان التوصيل بالتفصيل", "Delivery address")} />}
                      {delivery && <p className="text-sm font-bold">{t("رسوم التوصيل تُحدد عند تأكيد الطلب", "The delivery fee is set when your order is confirmed")}</p>}
                      {tried && addressError && <p role="alert" className="text-sm font-bold text-[#C40001]">{addressError}</p>}
                      <textarea className={field} maxLength={300} value={customer.note} onChange={set("note")} aria-label={t("ملاحظة", "Note")} placeholder={t("ملاحظة إضافية (اختياري)", "Additional note (optional)")} />
                    </div>
                  )}
                </div>
                {undo && (
                  <div role="status" className="flex items-center justify-between bg-[#271b17] px-4 py-1 text-white">
                    <span>{t("حُذف الصنف", "Item removed")}</span>
                    <button onClick={restore} className="min-h-11 min-w-11 font-bold underline">{t("تراجع", "Undo")}</button>
                  </div>
                )}
                <div className="border-t px-4 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
                  {order && <p className="mb-2 text-xs">{t(`تغيّرت السلة بعد الطلب رقم ${order.number}. التأكيد ينشئ طلباً جديداً.`, `Your cart changed since order ${order.number}. Confirming creates a new order.`)}</p>}
                  {error && <p role="alert" className="mb-2 text-sm font-bold text-[#C40001]">{error}</p>}
                  <div className="mb-2 flex justify-between text-lg font-bold"><span>{t("الإجمالي", "Total")}</span><span className="text-[#C40001]">{money(total)}</span></div>
                  <button disabled={busy || !cart.length} onClick={submit} className={primary}>{busy ? t("جارٍ تجهيز الطلب...", "Preparing...") : t("تأكيد الطلب عبر واتساب", "Confirm via WhatsApp")}</button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
