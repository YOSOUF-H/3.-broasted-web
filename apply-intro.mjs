import { readFileSync, writeFileSync } from "node:fs";
const path = "components/menu-app.tsx";
let s = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
let css = readFileSync("app/globals.css", "utf8");
if (s.includes("IntroSplash")) { console.log("مطبقة سابقاً"); process.exit(0); }
const at = (t, from = 0) => { const i = s.indexOf(t, from); if (i < 0) throw new Error("لم أجد: " + t + " — لم يتغير أي ملف"); return i; };
const start = at('<header className="hero-section');
const end = at("</header>", start) + "</header>".length;
s = s.slice(0, start) + `<IntroSplash ar={isAr} onToggleLocale={() => setLocale(isAr ? "en" : "ar")}
        address={isAr ? settings?.address_ar || "مواصي خانيونس — شمال مفترق شارع خمسة، مقابل كافيه نايس" : settings?.address_en || "Mawasi, Khan Younis"} />
      <header className="brand-pattern flex items-center justify-between px-4 py-3 text-white">
        <button onClick={() => setLocale(isAr ? "en" : "ar")} className="rounded-full border border-white/60 px-4 text-sm">
          {isAr ? "English" : "العربية"}
        </button>
        <span className="flex items-center gap-2 text-[#FEB518]">
          <b className="font-head text-3xl">{isAr ? "بروستد" : "Broasted"}</b>
          <img src="/brand/broasted-icon-cream.png" alt="" className="h-12 w-12 object-contain" />
        </span>
      </header>` + s.slice(end);
s = s.replace("import CartDrawer", () => 'import IntroSplash from "@/components/intro-splash";\nimport CartDrawer');
if (!s.includes("import IntroSplash")) throw new Error("لم أجد موضع الاستيراد — لم يتغير أي ملف");
css += `
/* شاشة الترحيب */
.intro-badge { background: #C40001; box-shadow: 0 16px 40px rgb(60 0 0 / 45%), inset 0 2px 3px rgb(255 255 255 / 18%); animation: intro-fade .5s 1.2s both; }
.intro-logo { animation: intro-reveal 1.3s cubic-bezier(.6,0,.3,1) both; }
.intro-later { animation: intro-fade .4s 1.7s both; }
@keyframes intro-reveal { from { clip-path: inset(0 0 0 100%); } to { clip-path: inset(0); } }
@keyframes intro-fade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.intro-skip :is(.intro-badge, .intro-logo, .intro-later) { animation: none; }
@media (prefers-reduced-motion: reduce) { .intro :is(.intro-badge, .intro-logo, .intro-later) { animation: none; } }
`;
writeFileSync(path, s);
writeFileSync("app/globals.css", css);
console.log("تمت إضافة شاشة الترحيب");
