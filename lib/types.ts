export type Locale = 'ar' | 'en';
export type AddOn = { id: string; name_ar: string; name_en: string; price_minor: number; is_available: boolean };
export type Variant = { id: string; name_ar: string; name_en: string; price_minor: number; is_available: boolean };
export type Product = { id: string; category_id: string; name_ar: string; name_en: string; description_ar: string; description_en: string; image_url: string | null; base_price_minor: number; is_available: boolean; is_featured: boolean; sort_order: number; variants: Variant[]; add_ons: AddOn[] };
export type Category = { id: string; name_ar: string; name_en: string; image_url: string | null; sort_order: number };
export type CartLine = { key: string; product: Product; variant: Variant | null; addOns: AddOn[]; removed: string[]; note: string; quantity: number };
export const money = (minor: number, currency = 'ILS', locale = 'ar-PS') => new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 2 }).format(minor / 100);
export const unitPrice = (line: CartLine) => (line.variant?.price_minor ?? line.product.base_price_minor) + line.addOns.reduce((s, a) => s + a.price_minor, 0);
