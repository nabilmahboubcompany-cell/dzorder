import { Image } from "@/components/ui/image";
import { lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// خلفية الهيرو المختارة في السمة: صورة أو فيديو، فوق اسم المتجر وزر الطلب.
export default function HeroMedia({ store, theme, t }) {
  const look = lookFor(theme);
  const video = theme.heroMediaType === "video";
  return (
    <section className="relative isolate overflow-hidden">
      {video ? (
        <video
          src={theme.heroMediaUrl}
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <Image src={theme.heroMediaUrl} alt={store.name} className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className="absolute inset-0 bg-black/45" />
      <div className="container-page relative flex flex-col items-start gap-2 py-12 text-white sm:py-16">
        <span className="text-[10px] font-semibold uppercase tracking-[0.28em] opacity-80">
          {store.name}
        </span>
        <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-4xl">{store.name}</h2>
        <p className="max-w-xl text-sm leading-relaxed opacity-90">{store.description || t("footer_fallback")}</p>
        <a
          href="#products"
          className={cn("mt-2 px-5 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90", look.btn)}
          style={{ backgroundColor: "var(--shop-primary)" }}
        >
          {t("order_now")}
        </a>
      </div>
    </section>
  );
}