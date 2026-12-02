import SectionHeading from "@/components/shop/SectionHeading";
import { radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function VideoSection({ section, theme }) {
  const v = section.values || {};
  const url = String(v.video_url || "").trim();
  if (!/^https?:\/\//i.test(url)) return null;

  return (
    <section className="pt-8">
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <video
        src={url}
        poster={v.poster || undefined}
        controls
        playsInline
        preload="metadata"
        className={cn("mt-4 w-full bg-black/90", radiusClassFor(theme))}
      />
    </section>
  );
}