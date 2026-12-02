import { Image } from "@/components/ui/image";
import { PackageCheck, ShieldCheck, Truck, Wallet } from "lucide-react";
import ExtraHero, { EXTRA_HERO_VARIANTS } from "@/components/shop/ExtraHero";
import HeroMedia from "@/components/shop/HeroMedia";
import { cn } from "@/lib/utils";

const primaryBtn =
  "rounded-[4px] px-5 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90";
const outlineBtn =
  "rounded-[4px] border border-[#111318] px-5 py-2.5 text-sm font-semibold text-[#111318] transition-colors hover:bg-[#111318] hover:text-white";

function Banner({ store, className }) {
  return (
    <div className={cn("relative h-full w-full overflow-hidden", className)}>
      {store.banner_url ? (
        <Image src={store.banner_url} alt={store.name} loading="eager" fetchPriority="high" className="h-full w-full object-cover" />
      ) : (
        <div
          className="h-full w-full"
          style={{ background: "linear-gradient(120deg, var(--shop-primary), var(--shop-secondary))" }}
        />
      )}
    </div>
  );
}

export default function StoreHero({ store, theme, t }) {
  // خلفية السمة (صورة أو فيديو) تتقدّم على نمط القالب.
  if (theme.heroMediaUrl && theme.heroMediaType !== "none") {
    return <HeroMedia store={store} theme={theme} t={t} />;
  }

  if (EXTRA_HERO_VARIANTS.includes(theme.hero)) {
    return <ExtraHero variant={theme.hero} store={store} t={t} />;
  }

  const cta = (
    <a
      href="#products"
      className="w-fit rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
      style={{ backgroundColor: "var(--shop-primary)" }}
    >
      {t("order_now")}
    </a>
  );

  if (theme.hero === "split") {
    return (
      <div className="container-page pt-5">
        <div className="grid items-stretch gap-0 overflow-hidden rounded-3xl border border-black/5 bg-white sm:grid-cols-2">
          <div className="flex flex-col justify-center gap-3 p-6 sm:p-8">
            <span
              className="w-fit rounded-full px-2.5 py-1 text-[10px] font-semibold"
              style={{ backgroundColor: "var(--shop-primary)", color: "#fff", opacity: 0.92 }}
            >
              {t("delivery_all_wilayas")}
            </span>
            <h2 className="font-display text-2xl font-extrabold text-black/85 sm:text-3xl">{store.name}</h2>
            <p className="text-sm leading-relaxed text-black/55">{store.description || t("footer_fallback")}</p>
            {cta}
          </div>
          <Banner store={store} className="min-h-44 sm:min-h-60" />
        </div>
      </div>
    );
  }

  if (theme.hero === "editorial") {
    return (
      <div className="container-page pt-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-black/40">
            متجر إلكتروني
          </span>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-black/85 sm:text-4xl">{store.name}</h2>
          <p className="max-w-xl text-sm leading-relaxed text-black/50">{store.description || t("footer_fallback")}</p>
          {cta}
        </div>
        <Banner store={store} className="mt-6 h-40 rounded-2xl sm:h-56" />
      </div>
    );
  }

  if (theme.hero === "block") {
    return (
      <div className="container-page pt-5">
        <div
          className="flex flex-col items-start gap-3 rounded-3xl px-6 py-9 sm:items-center sm:py-12 sm:text-center"
          style={{ backgroundColor: "var(--shop-primary)" }}
        >
          <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold text-white">
            {t("delivery_all_wilayas")}
          </span>
          <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">{store.name}</h2>
          <p className="max-w-xl text-sm leading-relaxed text-white/80">{store.description || t("footer_fallback")}</p>
          <a
            href="#products"
            className="w-fit rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black/80 transition-opacity hover:opacity-90"
          >
            {t("order_now")}
          </a>
        </div>
      </div>
    );
  }

  if (theme.hero === "spotlight") {
    return (
      <div className="relative overflow-hidden" style={{ backgroundColor: "var(--shop-secondary)" }}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[560px] -translate-x-1/2 rounded-full opacity-70"
          style={{ background: "radial-gradient(circle, var(--shop-primary) 0%, transparent 70%)" }}
        />
        <div className="container-page relative flex flex-col items-center gap-3 py-12 text-center sm:py-16">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold text-white/85">
            <ShieldCheck className="h-3 w-3" /> {t("no_account")}
          </span>
          <h2 className="font-display text-3xl font-extrabold text-white sm:text-[2.6rem]">{store.name}</h2>
          <p className="max-w-xl text-sm leading-relaxed text-white/70">{store.description || t("footer_fallback")}</p>
          <a
            href="#products"
            className="mt-1 w-fit rounded-full px-6 py-3 text-sm font-bold text-white transition-transform hover:-translate-y-0.5"
            style={{ backgroundColor: "var(--shop-primary)" }}
          >
            {t("products")}
          </a>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-white/60">
            <span className="flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5" /> {t("delivery_all_wilayas")}
            </span>
            <span className="flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5" /> الدفع عند الاستلام
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (theme.hero === "parcel") {
    const facts = [
      { icon: Truck, label: "التسليم", value: t("delivery_all_wilayas") },
      { icon: Wallet, label: "الدفع", value: "عند الاستلام" },
      { icon: ShieldCheck, label: "المعاينة", value: t("inspection") },
    ];
    return (
      <div className="container-page pt-6">
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr] lg:items-stretch">
          <div className="flex flex-col justify-between gap-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#5f656f]">
                الدفع عند الاستلام · {t("delivery_all_wilayas")}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#111318] sm:text-4xl">{store.name}</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#474d57]">{store.description || t("footer_fallback")}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a href="#products" className={primaryBtn} style={{ backgroundColor: "var(--shop-primary)" }}>
                  {t("order_now")}
                </a>
                <a href="/track" className={outlineBtn}>
                  {t("track_order")}
                </a>
              </div>
            </div>
            <ul className="border-t-[3px] border-[#111318]">
              {facts.map((fact) => (
                <li key={fact.label} className="flex items-center gap-3 border-b border-[#dfe2e6] px-0.5 py-2.5">
                  <fact.icon className="h-4 w-4 shrink-0 text-[#474d57]" />
                  <span className="w-16 shrink-0 text-[11px] font-semibold text-[#5f656f]">{fact.label}</span>
                  <span className="text-xs text-[#111318]">{fact.value}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="overflow-hidden rounded-[6px] border border-[#dfe2e6] bg-white">
            <div className="flex items-center justify-between border-b border-[#dfe2e6] px-3 py-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#474d57]">وصل التسليم</span>
              <span className="text-[10px] text-[#5f656f]">الدفع عند الاستلام</span>
            </div>
            <div className="bg-[#f1f2f4] p-3">
              {store.banner_url ? (
                <Image src={store.banner_url} alt={store.name} className="h-36 w-full object-contain sm:h-44" />
              ) : (
                <div className="grid h-36 place-items-center text-[#5f656f] sm:h-44">
                  <PackageCheck className="h-8 w-8" />
                </div>
              )}
            </div>
            <dl className="divide-y divide-[#dfe2e6]">
              {[
                { label: "المرسل", value: store.name },
                { label: "الهاتف", value: store.phone || "—" },
                { label: "التوصيل", value: "كل الولايات" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]">
                  <dt className="text-[#5f656f]">{row.label}</dt>
                  <dd className="num truncate font-semibold text-[#111318]">{row.value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center justify-between bg-[#111318] px-3 py-2.5 text-white">
              <span className="text-[11px] font-semibold">الدفع عند الاستلام</span>
              <span className="num text-sm font-bold">0.00 دج</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (theme.hero === "waybill") {
    return (
      <div className="border-b-[3px] border-[#111318] bg-white">
        <div className="container-page py-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.32em] text-[#5f656f]">متجر إلكتروني · توصيل لكل الولايات</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-[#111318] sm:text-4xl">{store.name}</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#474d57]">{store.description || t("footer_fallback")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <a href="#products" className={primaryBtn} style={{ backgroundColor: "var(--shop-primary)" }}>
              {t("order_now")}
            </a>
            <a href="/track" className={outlineBtn}>
              {t("track_order")}
            </a>
          </div>
        </div>
        <div className="border-t border-[#dfe2e6] bg-[#f1f2f4]">
          <div className="container-page grid grid-cols-2 divide-x divide-[#dfe2e6] sm:grid-cols-4">
            {[
              { label: "الدفع", value: "عند الاستلام" },
              { label: "التوصيل", value: "58 ولاية" },
              { label: "المعاينة", value: "قبل الدفع" },
              { label: "الحساب", value: "بدون حساب" },
            ].map((fact) => (
              <div key={fact.label} className="px-3 py-3">
                <p className="text-[10px] text-[#5f656f]">{fact.label}</p>
                <p className="mt-0.5 text-xs font-bold text-[#111318]">{fact.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (theme.hero === "route") {
    const steps = [
      { title: "اطلب الآن", line: "املأ الاسم، الهاتف والولاية في النموذج." },
      { title: "نتصل بك", line: "نؤكد الطلب معك هاتفياً قبل الإرسال." },
      { title: "استلم وادفع", line: "تستلم الطلب وتعاينه ثم تدفع عند الاستلام." },
    ];
    return (
      <div className="container-page pt-8">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#5f656f]">اطلب في أقل من دقيقة</span>
          <h2 className="font-display text-3xl font-bold text-[#111318] sm:text-4xl">{store.name}</h2>
          <p className="max-w-xl text-sm leading-relaxed text-[#474d57]">{store.description || t("footer_fallback")}</p>
          <a href="#products" className={cn(primaryBtn, "mt-1")} style={{ backgroundColor: "var(--shop-primary)" }}>
            {t("order_now")}
          </a>
        </div>
        <div className="relative mt-8">
          <div aria-hidden="true" className="absolute inset-x-0 top-3 hidden border-t border-dashed border-[#474d57] sm:block" />
          <ol className="grid gap-5 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="relative">
                <span className="num relative z-10 grid h-6 w-6 place-items-center rounded-full border border-[#111318] bg-white text-[10px] font-bold text-[#111318]">
                  {index + 1}
                </span>
                <p className="mt-2 text-sm font-bold text-[#111318]">{step.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#5f656f]">{step.line}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  if (theme.hero === "luxe") {
    return (
      <div className="container-page pt-8">
        <div className="grid gap-7 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
          <div className="order-2 lg:order-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.42em] text-[#8A7355]">
              مجموعة جديدة · 2026
            </p>
            <span aria-hidden="true" className="mt-3 block h-px w-16 bg-[#8A7355]/45" />
            <h2 className="mt-4 font-display text-[2rem] font-semibold leading-[1.15] tracking-tight text-[#1C1B19] sm:text-[2.7rem]">
              {store.name}
            </h2>
            <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-[#6B6357]">
              {store.description || t("footer_fallback")}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <a
                href="#products"
                className="px-6 py-2.5 text-[12.5px] font-semibold tracking-wide text-white"
                style={{ backgroundColor: "var(--shop-primary)" }}
              >
                {t("products")}
              </a>
              <a href="/track" className="border border-[#1C1B19]/20 px-6 py-2.5 text-[12.5px] font-semibold text-[#1C1B19]">
                {t("track_order")}
              </a>
            </div>
          </div>
          <div className="order-1 border border-[#1C1B19]/10 p-1.5 lg:order-2">
            <Banner store={store} className="h-64 sm:h-80" />
          </div>
        </div>
      </div>
    );
  }

  if (theme.hero === "minimal") {
    return (
      <div className="container-page pt-9">
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-[10px] uppercase tracking-[0.45em] text-black/35">متجر</p>
          <h2 className="font-display text-[2.1rem] font-light leading-[1.1] tracking-[-0.01em] text-[#111111] sm:text-[3.1rem]">
            {store.name}
          </h2>
          <p className="max-w-md text-[12.5px] leading-relaxed text-black/45">{store.description || t("footer_fallback")}</p>
          <div className="mt-1 flex items-center gap-3">
            <span aria-hidden="true" className="h-px w-8 bg-black/15" />
            <a href="#products" className="text-[11.5px] font-semibold uppercase tracking-[0.22em] text-[#111111] underline-offset-4 hover:underline">
              {t("order_now")}
            </a>
            <span aria-hidden="true" className="h-px w-8 bg-black/15" />
          </div>
        </div>
        <Banner store={store} className="mt-7 h-36 sm:h-52" />
      </div>
    );
  }

  if (theme.hero === "tech") {
    const stats = [
      { label: "التوصيل", value: t("delivery_all_wilayas") },
      { label: "الدفع", value: "عند الاستلام" },
      { label: "المعاينة", value: t("inspection") },
    ];
    return (
      <div className="relative overflow-hidden" style={{ backgroundColor: "var(--shop-secondary)" }}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.4) 1px, transparent 1px)",
            backgroundSize: "34px 34px",
          }}
        />
        <div className="container-page relative grid gap-6 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/85">
              <ShieldCheck className="h-3 w-3" /> {t("no_account")}
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-white sm:text-[2.6rem]">{store.name}</h2>
            <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-white/65">{store.description || t("footer_fallback")}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href="#products"
                className="rounded-xl px-5 py-2.5 text-[13px] font-bold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: "var(--shop-primary)" }}
              >
                {t("products")}
              </a>
              <a href="/track" className="rounded-xl border border-white/20 px-5 py-2.5 text-[13px] font-semibold text-white/85">
                {t("track_order")}
              </a>
            </div>
            <dl className="mt-6 grid grid-cols-3 gap-2 border-t border-white/10 pt-4">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="text-[10px] text-white/40">{stat.label}</dt>
                  <dd className="mt-0.5 truncate text-[11.5px] font-semibold text-white/85">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-2">
            <Banner store={store} className="h-44 rounded-xl sm:h-56" />
          </div>
        </div>
      </div>
    );
  }

  if (theme.hero === "market") {
    return (
      <div>
        <div style={{ backgroundColor: "var(--shop-primary)" }}>
          <div className="container-page flex flex-wrap items-center justify-between gap-2 py-2.5">
            <p className="text-[11.5px] font-bold text-white">الدفع عند الاستلام · توصيل سريع</p>
            <p className="text-[10.5px] text-white/85">
              {t("delivery_all_wilayas")}
            </p>
          </div>
        </div>
        <div className="container-page pt-5">
          <div className="grid gap-3 sm:grid-cols-[1.35fr_1fr]">
            <div className="overflow-hidden rounded-xl">
              <Banner store={store} className="h-40 sm:h-52" />
            </div>
            <div className="flex flex-col justify-center gap-2 rounded-xl border border-[#dfe2e6] bg-white p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#5f656f]">سوق اليوم</p>
              <h2 className="font-display text-xl font-bold leading-tight text-[#111318] sm:text-2xl">{store.name}</h2>
              <p className="line-clamp-2 text-[12px] leading-relaxed text-[#474d57]">{store.description || t("footer_fallback")}</p>
              <a
                href="#products"
                className="mt-1 w-fit rounded-md px-4 py-2 text-[12px] font-bold text-white"
                style={{ backgroundColor: "var(--shop-primary)" }}
              >
                {t("products")}
              </a>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { icon: Truck, label: t("delivery_all_wilayas") },
              { icon: Wallet, label: "الدفع عند الاستلام" },
              { icon: ShieldCheck, label: t("inspection") },
            ].map((fact) => (
              <div key={fact.label} className="flex items-center gap-1.5 rounded-md bg-[#f1f2f4] px-2.5 py-2">
                <fact.icon className="h-3.5 w-3.5 shrink-0 text-[#5f656f]" />
                <span className="truncate text-[10.5px] font-semibold text-[#474d57]">{fact.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (theme.hero === "mosaic") {
    return (
      <div className="container-page pt-5">
        <div className="grid gap-2.5 sm:grid-cols-3">
          <div
            className="flex flex-col justify-between gap-4 rounded-3xl p-5 sm:col-span-2 sm:row-span-2"
            style={{ backgroundColor: "var(--shop-primary)" }}
          >
            <span className="w-fit rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold text-white">
              {t("delivery_all_wilayas")}
            </span>
            <div>
              <h2 className="font-display text-3xl font-extrabold leading-tight text-white sm:text-[2.4rem]">{store.name}</h2>
              <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-white/85">
                {store.description || t("footer_fallback")}
              </p>
            </div>
            <a href="#products" className="w-fit rounded-full bg-white px-5 py-2.5 text-[12.5px] font-bold text-black/80">
              {t("order_now")}
            </a>
          </div>
          <div className="overflow-hidden rounded-3xl">
            <Banner store={store} className="h-32 sm:h-[152px]" />
          </div>
          <div
            className="flex flex-col justify-center gap-1 rounded-3xl p-4"
            style={{ backgroundColor: "var(--shop-secondary)" }}
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/55">الدفع</p>
            <p className="text-sm font-bold text-white">عند الاستلام</p>
            <p className="text-[11px] text-white/60">تستلم، تعاين، ثم تدفع.</p>
          </div>
        </div>
      </div>
    );
  }

  if (theme.hero === "horizon") {
    return (
      <section className="container-page pt-6 sm:pt-10">
        <div className="grid items-center gap-6 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
          <div className="order-2 lg:order-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-black/55">
              <ShieldCheck className="h-3 w-3" /> {t("delivery_all_wilayas")}
            </span>
            <h2 className="mt-4 font-display text-[clamp(1.9rem,5vw,3.3rem)] font-extrabold leading-[1.06] tracking-[-0.02em] text-black/88">
              {store.name}
            </h2>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-black/55 sm:text-[15px]">
              {store.description || t("footer_fallback")}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <a
                href="#products"
                className="rounded-full px-6 py-3 text-[13px] font-bold text-white shadow-sm transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: "var(--shop-primary)" }}
              >
                {t("order_now")}
              </a>
              <a
                href="#products"
                className="rounded-full border border-black/15 px-6 py-3 text-[13px] font-semibold text-black/75 transition-colors hover:border-black/40"
              >
                {t("products")}
              </a>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] text-black/50">
              <span className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5" /> {t("delivery_all_wilayas")}
              </span>
              <span className="flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5" /> الدفع عند الاستلام
              </span>
              <span className="flex items-center gap-1.5">
                <PackageCheck className="h-3.5 w-3.5" /> {t("inspection")}
              </span>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <div className="relative">
              <div className="overflow-hidden rounded-2xl border border-black/5 bg-black/[0.03]">
                <Banner store={store} className="aspect-[4/3] w-full lg:aspect-[4/4.2]" />
              </div>
              <div className="absolute -bottom-3 start-3 hidden rounded-xl border border-black/5 bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur sm:block">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-black/40">الدفع</p>
                <p className="text-[12.5px] font-bold text-black/80">عند الاستلام</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="relative h-44 w-full overflow-hidden sm:h-64">
      <Banner store={store} />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-5 pb-5 pt-12">
        <div className="container-page">
          <p className="font-display text-xl font-bold text-white sm:text-2xl">{store.name}</p>
          <p className="line-clamp-1 text-[11px] text-white/80 sm:text-sm">
            {store.description || t("delivery_all_wilayas")}
          </p>
        </div>
      </div>
    </div>
  );
}