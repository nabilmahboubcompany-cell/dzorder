import { Image } from "@/components/ui/image";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function BannerSection({ section, store, theme, t }) {
  const values = section.values;
  const look = lookFor(theme);
  const image = values.image || store.banner_url;

  return (
    <section className="pt-8">
      <div className={cn("relative overflow-hidden", look.card, radiusClassFor(theme))}>
        {image ? (
          <Image src={image} alt={values.title || store.name} className="h-48 w-full object-cover sm:h-64" />
        ) : (
          <div
            className="h-48 w-full sm:h-64"
            style={{ background: "linear-gradient(120deg, var(--shop-primary), var(--shop-secondary))" }}
          />
        )}
        <div className="absolute inset-0 flex flex-col justify-center gap-2 bg-gradient-to-l from-black/70 via-black/35 to-transparent p-5 sm:p-8">
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">{values.title}</h2>
          {values.subtitle ? (
            <p className="max-w-sm text-[12.5px] leading-relaxed text-white/80">{values.subtitle}</p>
          ) : null}
          {values.cta_label ? (
            <a
              href={values.cta_href}
              className="mt-1 inline-flex w-fit items-center rounded-full bg-white px-4 py-2 text-[12.5px] font-semibold text-black/80 transition-opacity hover:opacity-90"
            >
              {values.cta_label}
            </a>
          ) : null}
        </div>
      </div>
      <span className="sr-only">{t("order_now")}</span>
    </section>
  );
}