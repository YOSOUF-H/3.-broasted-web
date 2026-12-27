import { useEffect, useRef } from "react";

/** إغلاق بزر Escape، وحصر التركيز داخل النافذة، وإعادته بعد الإغلاق. */
export function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close.current();
      const box = ref.current;
      if (e.key !== "Tab" || !box) return;
      const items = box.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input, textarea, select");
      const first = items[0];
      const last = items[items.length - 1];
      if (!first) return e.preventDefault();
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === box || !box.contains(active))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (active === last || !box.contains(active))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); previous?.focus(); };
  }, [open]);
  return ref;
}
