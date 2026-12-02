import { CheckCircle2 } from "lucide-react";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function MediaTextSection({ section, theme, ctx = {} }) {
  const values = section.values || {};
  const look = lookFor(theme);
  const image = values.image || ctx.product?.images?.[0] || "";
  const bullets = (values.items || []).filter((item) => String(item?.text || "").trim());
  const imageFirst = values.image_side !== "end";

  return (
    <section className={cn("pt-8", look.section)}>
      <div className="grid items-center gap-6 lg:grid-cols-2 lg:gap-10">
        <div className={imageFirst ? "lg:order-1" : "lg:order-2"}>
          {image ? (
            <img
              src={image}
              alt={values.title || ""}
              loading="lazy"
              className={cn("h-64 w-full object-cover sm:h-80", radiusClassFor(theme), look.card)}
            />
          ) : (
            <div className={cn("h-64 w-full sm:h-80", radiusClassFor(theme), look.surface)} />
          )}
        </div>

        <div className={imageFirst ? "lg:order-2" : "lg:order-1"}>
          {values.eyebrow ? <p className={look.eyebrow}>{values.eyebrow}</p> : null}
          {values.title ? <h2 className={cn("mt-1.5", look.heading, look.ink)}>{values.title}</h2> : null}
          {values.body ? (
            <p className={cn("mt-3 whitespace-pre-line text-[13px] leading-relaxed", look.muted)}>{values.body}</p>
          ) : null}

          {bullets.length ? (
            <ul className="mt-4 space-y-2">
              {bullets.map((item, index) => (
                <li key={index} className={cn("flex items-start gap-2 text-[12.5px] leading-relaxed", look.ink)}>
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--shop-primary)" }} />
                  {item.text}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}