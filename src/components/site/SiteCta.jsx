import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";

const badges = ["بلا بطاقة بنكية", "دعم بالعربية", "الأسعار بالدينار", "بلا عقود"];

export function SiteCta() {
  return (
    <section className="bg-primary py-20 text-primary-foreground lg:py-28">
      <div className="container-page">
        <h2 className="max-w-3xl font-display text-[clamp(2rem,6vw,4.5rem)] font-bold leading-[1.12] tracking-tight">
          بائعين كثر يخسرو فلوس…
          <br />
          ماشي من المنتج، من التنظيم
        </h2>
        <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-primary-foreground/85">
          ابدأ اليوم مجاناً، وشوف أول طلب يمرّ من المتجر حتى الكاش في مكان واحد — بلا Excel، بلا دفاتر، وبلا محادثات
          مبعثرة.
        </p>

        <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            to="/register"
            className="group inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-navy-50 px-7 text-sm font-semibold text-navy-950 transition-colors hover:bg-white"
          >
            أنشئ متجرك مجاناً
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          </Link>
          <Link
            to="/lifetime"
            className="inline-flex h-12 items-center justify-center rounded-[10px] border border-primary-foreground/40 px-7 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10"
          >
            عرض مدى الحياة — 200 مقعد
          </Link>
        </div>

        <ul className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-primary-foreground/80">
          {badges.map((badge) => (
            <li key={badge} className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              {badge}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}