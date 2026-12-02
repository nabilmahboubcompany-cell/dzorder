import { Image } from "@/components/ui/image";
import StoreHero from "@/components/shop/StoreHero";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const ctaNode = (label, background) => (
  <a
    href="#product-order"
    className="inline-flex w-fit items-center rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
    style={{ backgroundColor: background }}
  >
    {label}
  </a>
);

export default function HeroSection({ section, store, theme, t, ctx = {} }) {
  const values = section.values;
  if (values.style === "template") return <StoreHero store={store} theme={theme} t={t} />;

  if (values.style === "video") {
    const videoUrl = String(values.video_url || "").trim();
    return (
      <section className="relative mt-4 overflow-hidden">
        {/^https?:\/\//i.test(videoUrl) ? (
          <video
            src={videoUrl}
            poster={values.image || store.banner_url || undefined}
            autoPlay
            muted
            loop
            playsInline
            className="h-64 w-full object-cover sm:h-96"
          />
        ) : values.image || store.banner_url ? (
          <Image src={values.image || store.banner_url} alt={store.name} className="h-64 w-full object-cover sm:h-96" />
        ) : (
          <div className="h-64 w-full sm:h-96" style={{ background: "linear-gradient(120deg, var(--shop-primary), var(--shop-secondary))" }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 pb-7">
          {values.eyebrow ? (
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/70">{values.eyebrow}</p>
          ) : null}
          <h2 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-4xl">{values.title || store.name}</h2>
          {values.subtitle ? (
            <p className="mt-1.5 max-w-lg text-[12.5px] leading-relaxed text-white/80 sm:text-sm">{values.subtitle}</p>
          ) : null}
          <div className="mt-3">{ctaNode(values.cta_label || t("order_now"), "var(--shop-primary)")}</div>
        </div>
      </section>
    );
  }

  if (values.style === "product") {
    const product = ctx.product || null;
    const image = values.image || product?.images?.[0] || store.banner_url || "";
    const price = product?.price ? `${Number(product.price).toLocaleString("en-US")} د.ج` : "";
    return (
      <section className="pt-5">
        <div className="grid items-center gap-5 overflow-hidden bg-[color:var(--shop-card)] sm:grid-cols-2">
          <div className="order-2 p-5 sm:order-1 sm:p-7">
            {values.eyebrow ? (
              <span
                className="inline-block rounded-full px-2.5 py-1 text-[10px] font-semibold text-white"
                style={{ backgroundColor: "var(--shop-primary)" }}
              >
                {values.eyebrow}
              </span>
            ) : null}
            <h2 className="mt-2 font-display text-2xl font-extrabold text-black/85 sm:text-3xl">
              {values.title || product?.name || store.name}
            </h2>
            {values.subtitle ? (
              <p className="mt-2 text-[13px] leading-relaxed text-black/55">{values.subtitle}</p>
            ) : null}
            {price ? (
              <p className="num mt-3 text-xl font-extrabold" style={{ color: "var(--shop-primary)" }}>
                {price}
              </p>
            ) : null}
            <div className="mt-3">{ctaNode(values.cta_label || t("order_now"), "var(--shop-primary)")}</div>
          </div>
          <div className="order-1 min-h-52 sm:order-2 sm:min-h-72">
            {image ? (
              <Image src={image} alt={product?.name || store.name} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full" style={{ background: "linear-gradient(120deg, var(--shop-primary), var(--shop-secondary))" }} />
            )}
          </div>
        </div>
      </section>
    );
  }

  const look = lookFor(theme);
  const title = values.title || store.name;
  const subtitle = values.subtitle || store.description || t("footer_fallback");
  const image = values.image || store.banner_url;

  const cta = (
    <a
      href="#products"
      className="inline-flex w-fit items-center rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
      style={{ backgroundColor: "var(--shop-primary)" }}
    >
      {values.cta_label || t("order_now")}
    </a>
  );

  if (values.style === "overlay") {
    return (
      <section className="relative mt-4 h-60 w-full overflow-hidden sm:h-96">
        {image ? (
          <Image src={image} alt={store.name} className="h-full w-full object-cover" />
        ) : (
          <div
            className="h-full w-full"
            style={{ background: "linear-gradient(120deg, var(--shop-primary), var(--shop-secondary))" }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 pb-7">
          {values.eyebrow ? (
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/70">{values.eyebrow}</p>
          ) : null}
          <h2 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-4xl">{title}</h2>
          <p className="mt-1.5 max-w-lg text-[12.5px] leading-relaxed text-white/80 sm:text-sm">{subtitle}</p>
          <div className="mt-3">{cta}</div>
        </div>
      </section>
    );
  }

  if (values.style === "text") {
    return (
      <section className="pt-8">
        <div className="flex flex-col items-center gap-3 text-center">
          {values.eyebrow ? (
            <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-black/40">{values.eyebrow}</span>
          ) : null}
          <h2 className={cn("font-display text-3xl font-extrabold tracking-tight sm:text-4xl", look.ink)}>{title}</h2>
          <p className={cn("max-w-xl text-sm leading-relaxed", look.muted)}>{subtitle}</p>
          {cta}
        </div>
      </section>
    );
  }

  return (
    <section className="pt-5">
      <div className={cn("grid overflow-hidden bg-white sm:grid-cols-2", look.card, radiusClassFor(theme))}>
        <div className="flex flex-col justify-center gap-3 p-6 sm:p-8">
          {values.eyebrow ? (
            <span
              className="w-fit rounded-full px-2.5 py-1 text-[10px] font-semibold text-white"
              style={{ backgroundColor: "var(--shop-primary)" }}
            >
              {values.eyebrow}
            </span>
          ) : null}
          <h2 className={cn("font-display text-2xl font-extrabold sm:text-3xl", look.ink)}>{title}</h2>
          <p className={cn("text-sm leading-relaxed", look.muted)}>{subtitle}</p>
          {cta}
        </div>
        <div className="min-h-44 sm:min-h-60">
          {image ? (
            <Image src={image} alt={store.name} className="h-full w-full object-cover" />
          ) : (
            <div
              className="h-full w-full"
              style={{ background: "linear-gradient(120deg, var(--shop-primary), var(--shop-secondary))" }}
            />
          )}
        </div>
      </div>
    </section>
  );
}