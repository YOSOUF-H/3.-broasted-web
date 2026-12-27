export type Price = { was: number; now: number };

export default function PriceTag({ price, money, ar, big }: { price: Price; money: (n: number) => string; ar: boolean; big?: boolean }) {
  const off = price.was > price.now;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <b className={`rounded-full bg-[#FEB518] px-3 py-1 text-[#271b17] ${big ? "text-2xl" : "text-base"}`}>{money(price.now)}</b>
      {off && <del className="text-sm text-[#271b17]/70" aria-label={ar ? `السعر قبل الخصم ${money(price.was)}` : `Original price ${money(price.was)}`}>{money(price.was)}</del>}
      {off && <span className="rounded-full bg-[#C40001] px-2 py-0.5 text-xs font-bold text-white">{ar ? "عرض" : "Offer"}</span>}
    </span>
  );
}
