import { describe, it, expect } from "vitest";
import { reconcileCart, cartSignature, isValidPhone } from "../lib/cart";
import type { CartLine, Product } from "../lib/types";

const product: Product = { id: "p", category_id: "c", name_ar: "وجبة", name_en: "Meal", description_ar: "", description_en: "", image_url: null, base_price_minor: 2000, is_available: true, is_featured: false, sort_order: 0, variants: [], add_ons: [] };
const line: CartLine = { key: "1", product, variant: null, addOns: [], removed: [], note: "", quantity: 2 };

describe("cart", () => {
  it("refreshes stored prices", () => expect(reconcileCart([line], [{ ...product, base_price_minor: 2500 }]).cart[0].product.base_price_minor).toBe(2500));
  it("drops unavailable items", () => {
    const r = reconcileCart([line], [{ ...product, is_available: false }]);
    expect(r.cart).toHaveLength(0);
    expect(r.dropped).toHaveLength(1);
  });
  it("signature ignores keys and prices, not quantity", () => {
    expect(cartSignature([{ ...line, key: "2" }])).toBe(cartSignature([line]));
    expect(cartSignature([{ ...line, quantity: 3 }])).not.toBe(cartSignature([line]));
  });
  it("validates phones including Arabic digits", () => {
    expect(isValidPhone("٠٥٩٩١٢٣٤٥٦")).toBe(true);
    expect(isValidPhone("123")).toBe(false);
  });
});
