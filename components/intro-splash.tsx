"use client";
import { useEffect, useState } from "react";
import { useDialog } from "@/lib/use-dialog";
import IntroLogo from "./intro-logo";
import "./intro.css";

const SEEN = "broasted-intro-seen";

export default function IntroSplash({ ar, address, onToggleLocale }: { ar: boolean; address: string; onToggleLocale: () => void }) {
  const [open, setOpen] = useState(true);
  const [skip, setSkip] = useState(false);
  const close = () => {
    try { sessionStorage.setItem(SEEN, "1"); } catch {}
    setOpen(false);
  };
  const ref = useDialog(open, close);

  useEffect(() => {
    try { if (sessionStorage.getItem(SEEN)) setOpen(false); } catch {}
  }, []);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;
  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={ar ? "مرحباً بكم في بروستد" : "Welcome to Broasted"}
      onClick={() => setSkip(true)}
      className={`bi isolate fixed inset-0 z-[80] flex h-dvh flex-col items-center px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center outline-none ${skip ? "bi-skip" : ""}`}>
      <button onClick={onToggleLocale} className="self-end rounded-full border border-white/60 px-4 text-sm text-white">
        {ar ? "English" : "العربية"}
      </button>
      <div className="flex flex-1 flex-col items-center justify-center">
        <div className="bi-badge flex flex-col items-center rounded-[45%] px-4 py-6">
          <img src="/brand/broasted-icon-cream.png" alt="" className="bi-rooster h-24 w-24 object-contain" />
          <IntroLogo />
        </div>
        <p className="bi-later font-head mt-6 text-3xl font-extrabold text-white">{ar ? "المنيو" : "MENU"}</p>
        <p className="bi-later mt-1 text-white">{ar ? "اختَر وجبتك واستمتع بالطعم المقرمش" : "Choose your meal and enjoy the crunch"}</p>
      </div>
      <button onClick={close} className="bi-later w-full max-w-xs rounded-full bg-[#FEB518] py-4 font-head text-xl font-extrabold text-[#271b17] shadow-xl">
        {ar ? "يلا نطلب ←" : "Let’s order →"}
      </button>
      <p className="bi-later mt-4 text-sm text-white">{address}</p>
    </div>
  );
}
