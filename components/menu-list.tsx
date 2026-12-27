import type { Product } from "@/lib/types";
import PriceTag, { type Price } from "./price-tag";

export default function MenuList({ products, ar, money, priceOf, onPick }: {
  products: Product[]; ar: boolean; money: (n: number) => string;
  priceOf: (p: Product) => Price; onPick: (p: Product) => void;
}) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {products.map((p) => (
        <li key={p.id}>
          <button disabled={!p.is_available} onClick={() => onPick(p)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-start shadow-sm disabled:opacity-50">
            {p.image_url ? (
              <img src={p.image_url} alt="" loading="lazy" className="size-24 shrink-0 object-contain" />
            ) : (
              <span className="grid size-24 shrink-0 place-items-center rounded-2xl bg-[#C40001]">
                <img src="/brand/broasted-icon-cream.png" alt="" className="size-14 object-contain" />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="font-head block text-lg font-bold">{ar ? p.name_ar : p.name_en}</span>
              <PriceTag price={priceOf(p)} money={money} ar={ar} />
              {!p.is_available && <span className="block text-sm">{ar ? "نفد" : "Sold out"}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
