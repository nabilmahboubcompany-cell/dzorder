import { Image } from "@/components/ui/image";
import { ShieldCheck, Sparkles, Truck, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

// Additional hero compositions for the newer templates. Each one is its own
// structure, not a recolour of an existing hero.
export const EXTRA_HERO_VARIANTS = ["aura", "pulse", "maison", "fresh", "techline"];

function Banner({ store, className }) {
  return (
    <div className={cn("relative h-full w-full overflow-hidden", className)}>
      {store.banner_url ? (
        <Image src={store.banner_url} alt={store.name} className="h-full w-full object-cover" />
      ) : (
        <div
          className="h-full w-full"
          style={{ background: "linear-gradient(135deg, var(--shop-primary), var(--shop-secondary))" }}
        />
      )}
    </div>
  );
}

export default function ExtraHero({ variant, store, t }) {
  const cta = (className) => (
    <a
      href="#products"
      className={cn(
        "w-fit px-5 py-2.5 text-[12.5px] font-semibold transition-opacity hover:opacity-85",
        className,
      )}
      style={{ backgroundColor: "var(--shop-primary)", color: "#fff" }}
    >
      {t("order_now")}
    </a>
  );

  if (variant === "aura") {
    return (
      <div className="container-page pt-6">
        <div
          className="relative overflow-hidden px-6 py-12 text-center sm:py-16"
          style={{ backgroundColor: "var(--shop-secondary)" }}
        >
          <div className="pointer-events-none absolute inset-3 border border-white/20" />
          <p className="text-[10px] uppercase tracking-[0.42em] text-white/55">Maison · DzOrder</p>
          <h2 className="mt-4 font-display text-3xl font-light tracking-[0.08em] text-white sm:text-5xl">
            {store.name}
          </h2>
          <div className="mx-auto mt-5 h-px w-16" style={{ backgroundColor: "var(--shop-primary)" }} />
          <p className="mx-auto mt-4 max-w-md text-[12.5px] leading-relaxed text-white/70">
            {store.description || t("footer_fallback")}
          </p>
          <div className="mt-7 flex justify-center">{cta("")}</div>
        </div>
      </div>
    );
  }

  if (variant === "pulse") {
    return (
      <div className="container-page pt-5">
        <div className="relative overflow-hidden" style={{ backgroundColor: "var(--shop-secondary)" }}>
          <div
            className="absolute -end-16 top-0 h-full w-2/3 -skew-x-12 opacity-90"
            style={{ backgroundColor: "var(--shop-primary)" }}
          />
          <div className="relative grid gap-6 p-6 sm:grid-cols-[1.4fr_1fr] sm:p-8">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.32em] text-white/60">Performance</p>
              <h2 className="mt-2 font-display text-3xl font-black uppercase leading-none tracking-tight text-white sm:text-5xl">
                {store.name}
              </h2>
              <p className="mt-3 max-w-sm text-[12.5px] leading-relaxed text-white/75">
                {store.description || t("footer_fallback")}
              </p>
              <a
                href="#products"
                className="mt-5 inline-block bg-white px-5 py-2.5 text-[12.5px] font-bold text-black"
              >
                {t("products")}
              </a>
            </div>
            <div className="grid grid-cols-3 gap-2 self-end sm:grid-cols-1">
              {[
                { value: "24h", label: "تجهيز" },
                { value: "58", label: "ولاية" },
                { value: "COD", label: "الدفع" },
              ].map((stat) => (
                <div key={stat.label} className="bg-black/25 px-2.5 py-2 backdrop-blur-sm">
                  <p className="num text-base font-black text-white">{stat.value}</p>
                  <p className="text-[10px] text-white/60">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "maison") {
    return (
      <div className="container-page pt-5">
        <div className="overflow-hidden">
          <Banner store={store} className="h-48 sm:h-72" />
        </div>
        <div className="mt-5 grid gap-3 border-b border-black/10 pb-5 sm:grid-cols-[auto_1fr_auto] sm:items-end">
          <p className="text-[10px] uppercase tracking-[0.32em] text-black/40">Collection</p>
          <div>
            <h2 className="font-display text-2xl font-semibold text-black/85 sm:text-3xl">{store.name}</h2>
            <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-black/55">
              {store.description || t("footer_fallback")}
            </p>
          </div>
          {cta("rounded-none")}
        </div>
      </div>
    );
  }

  if (variant === "fresh") {
    return (
      <div className="container-page pt-5">
        <div
          className="grid gap-4 rounded-[2rem] p-6 sm:grid-cols-[1.2fr_1fr] sm:items-center sm:p-8"
          style={{ backgroundColor: "var(--shop-secondary)" }}
        >
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10.5px] font-semibold text-white">
              <Sparkles className="h-3 w-3" /> طبيعي 100%
            </span>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">{store.name}</h2>
            <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-white/80">
              {store.description || t("footer_fallback")}
            </p>
            <a
              href="#products"
              className="mt-4 inline-block rounded-full bg-white px-5 py-2.5 text-[12.5px] font-bold text-black/80"
            >
              {t("order_now")}
            </a>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { icon: Truck, label: t("delivery_all_wilayas") },
              { icon: Wallet, label: "عند الاستلام" },
              { icon: ShieldCheck, label: t("inspection") },
            ].map((fact) => (
              <div key={fact.label} className="rounded-2xl bg-white/15 p-2.5 text-center">
                <fact.icon className="mx-auto h-4 w-4 text-white" strokeWidth={1.6} />
                <p className="mt-1.5 text-[10px] leading-tight text-white/85">{fact.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // techline
  return (
    <div className="container-page pt-5">
      <div
        className="relative overflow-hidden border border-white/10 p-6 sm:p-8"
        style={{ backgroundColor: "var(--shop-secondary)" }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="relative grid gap-5 sm:grid-cols-[1.5fr_1fr] sm:items-center">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/45">spec / 01</p>
            <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">{store.name}</h2>
            <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-white/70">
              {store.description || t("footer_fallback")}
            </p>
            <a
              href="#products"
              className="mt-4 inline-block border px-5 py-2.5 text-[12.5px] font-semibold text-white"
              style={{ borderColor: "var(--shop-primary)" }}
            >
              {t("products")}
            </a>
          </div>
          <ul className="space-y-1.5 font-mono text-[11px] text-white/60">
            {["ضمان أصلي", "توصيل مؤمّن", "دفع عند الاستلام", "إرجاع خلال 7 أيام"].map((line) => (
              <li key={line} className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>{line}</span>
                <span style={{ color: "var(--shop-primary)" }}>✓</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}