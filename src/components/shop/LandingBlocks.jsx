import { useEffect, useMemo, useState } from "react";
import { Check, Star } from "lucide-react";
import { lookFor, mediaRadiusClassFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

function ImagesBlock({ block, theme }) {
  const { images = [], layout = "stack", caption = "" } = block.values;
  if (!images.length) return null;
  const look = lookFor(theme);
  const radius = mediaRadiusClassFor(theme);

  if (layout === "grid") {
    return (
      <div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          {images.map((src, index) => (
            <img
              key={`${src}-${index}`}
              src={src}
              alt=""
              loading="lazy"
              className={cn("w-full object-cover", radius)}
            />
          ))}
        </div>
        {caption ? <p className={cn("mt-2 text-center text-[11.5px]", look.muted)}>{caption}</p> : null}
      </div>
    );
  }

  const single = layout === "single" || images.length === 1;
  return (
    <div>
      <div className={cn("mx-auto", single ? "max-w-3xl" : "max-w-2xl space-y-2.5 sm:space-y-3")}>
        {images.map((src, index) => (
          <img
            key={`${src}-${index}`}
            src={src}
            alt=""
            loading="lazy"
            className={cn("w-full object-cover", radius)}
          />
        ))}
      </div>
      {caption ? <p className={cn("mt-2 text-center text-[11.5px]", look.muted)}>{caption}</p> : null}
    </div>
  );
}

// يوتيوب أو ملف فيديو مباشر فقط — أي رابط آخر لا يُعرض.
function videoSource(url) {
  const value = String(url || "").trim();
  const youtube = value.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  );
  if (youtube) return { kind: "iframe", src: `https://www.youtube.com/embed/${youtube[1]}` };
  if (/^https?:\/\/[^\s"'<>]+\.(mp4|webm|ogg)(\?|#|$)/i.test(value)) return { kind: "video", src: value };
  return null;
}

function VideoBlock({ block, theme }) {
  const { title, url, caption } = block.values;
  const look = lookFor(theme);
  const radius = mediaRadiusClassFor(theme);
  const source = videoSource(url);
  if (!source) return null;

  return (
    <div className="mx-auto max-w-3xl">
      {title ? <h2 className={cn("mb-3 text-center text-balance", look.heading, look.ink)}>{title}</h2> : null}
      <div className={cn("overflow-hidden bg-black", radius)}>
        {source.kind === "iframe" ? (
          <iframe
            src={source.src}
            title={title || "فيديو المنتج"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            className="aspect-video w-full"
          />
        ) : (
          <video src={source.src} controls playsInline className="aspect-video w-full" />
        )}
      </div>
      {caption ? <p className={cn("mt-2 text-center text-[11.5px]", look.muted)}>{caption}</p> : null}
    </div>
  );
}

const pad = (value) => String(value).padStart(2, "0");

function CountdownBlock({ block, theme }) {
  const { title, deadline, note } = block.values;
  const look = lookFor(theme);
  const target = useMemo(() => {
    const parsed = new Date(String(deadline || "").replace(" ", "T"));
    return Number.isNaN(parsed.getTime()) ? null : parsed.getTime();
  }, [deadline]);

  const [remaining, setRemaining] = useState(null);

  useEffect(() => {
    if (!target) return undefined;
    const tick = () => setRemaining(Math.max(0, target - Date.now()));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [target]);

  if (!title && !note && !target) return null;

  const total = Math.max(0, remaining ?? 0);
  const days = Math.floor(total / 86400000);
  const hours = Math.floor((total % 86400000) / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const cells = [
    { value: days, label: "يوم" },
    { value: hours, label: "ساعة" },
    { value: minutes, label: "دقيقة" },
    { value: seconds, label: "ثانية" },
  ];

  return (
    <div className="mx-auto max-w-xl text-center">
      {title ? <h2 className={cn("text-balance", look.heading, look.ink)}>{title}</h2> : null}
      <div className="mt-3 grid grid-cols-4 gap-2">
        {cells.map((cell) => (
          <div
            key={cell.label}
            className={cn("bg-[color:var(--shop-card)] px-2 py-3", look.card, radiusClassFor(theme))}
          >
            <p className="num text-xl font-bold leading-none" style={{ color: "var(--shop-primary)" }}>
              {pad(cell.value)}
            </p>
            <p className={cn("mt-1 text-[10.5px]", look.muted)}>{cell.label}</p>
          </div>
        ))}
      </div>
      {note ? <p className={cn("mt-2 text-[11.5px]", look.muted)}>{note}</p> : null}
    </div>
  );
}

function HeadingBlock({ block, theme, isFirst }) {
  const { eyebrow, title, subtitle, align = "center" } = block.values;
  const look = lookFor(theme);
  if (!title && !subtitle) return null;
  const Title = isFirst ? "h1" : "h2";
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow ? (
        <p className={cn(look.eyebrow, align === "center" && "flex items-center justify-center gap-2")}>{eyebrow}</p>
      ) : null}
      {title ? <Title className={cn("mt-2 text-balance", look.heading, look.ink)}>{title}</Title> : null}
      {subtitle ? (
        <p className={cn("mt-2.5 text-[13px] leading-[1.9]", look.muted, align === "center" && "mx-auto max-w-xl")}>
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

function TextBlock({ block, theme }) {
  const { title, body } = block.values;
  const look = lookFor(theme);
  if (!body) return null;
  const paragraphs = String(body).split(/\n{2,}/).filter(Boolean);
  return (
    <div className="mx-auto max-w-2xl">
      {title ? <h2 className={cn("text-balance", look.heading, look.ink)}>{title}</h2> : null}
      <div className="mt-2.5 space-y-2.5">
        {paragraphs.map((paragraph, index) => (
          <p key={index} className={cn("whitespace-pre-line text-[13px] leading-[1.95]", look.muted)}>
            {paragraph}
          </p>
        ))}
      </div>
    </div>
  );
}

function FeaturesBlock({ block, theme }) {
  const { title, items = [] } = block.values;
  const look = lookFor(theme);
  if (!items.length) return null;
  return (
    <div>
      {title ? <h2 className={cn("text-center text-balance", look.heading, look.ink)}>{title}</h2> : null}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, index) => (
          <div
            key={`${item.title}-${index}`}
            className={cn("bg-[color:var(--shop-card)] p-4", look.card, radiusClassFor(theme))}
          >
            <span
              className="grid h-8 w-8 place-items-center rounded-full"
              style={{
                backgroundColor: "color-mix(in srgb, var(--shop-primary) 12%, white)",
                color: "var(--shop-primary)",
              }}
            >
              <Check className="h-4 w-4" strokeWidth={2.4} />
            </span>
            {item.title ? <p className={cn("mt-2.5 text-[13px] font-semibold", look.ink)}>{item.title}</p> : null}
            {item.text ? <p className={cn("mt-1 text-[11.5px] leading-relaxed", look.muted)}>{item.text}</p> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function FaqBlock({ block, theme }) {
  const { title, items = [] } = block.values;
  const look = lookFor(theme);
  if (!items.length) return null;
  return (
    <div className="mx-auto max-w-2xl">
      {title ? <h2 className={cn("text-balance", look.heading, look.ink)}>{title}</h2> : null}
      <div className="mt-3 divide-y divide-black/[0.08]">
        {items.map((item, index) => (
          <details key={`${item.question}-${index}`} className="group py-3">
            <summary className={cn("flex cursor-pointer list-none items-center justify-between gap-3 text-[13px] font-semibold", look.ink)}>
              {item.question}
              <span className="text-[18px] leading-none text-black/30 transition-transform group-open:rotate-45">+</span>
            </summary>
            {item.answer ? (
              <p className={cn("mt-2 text-[12.5px] leading-[1.9]", look.muted)}>{item.answer}</p>
            ) : null}
          </details>
        ))}
      </div>
    </div>
  );
}

function ReviewsBlock({ block, theme }) {
  const { title, items = [] } = block.values;
  const look = lookFor(theme);
  if (!items.length) return null;
  return (
    <div>
      {title ? <h2 className={cn("text-center text-balance", look.heading, look.ink)}>{title}</h2> : null}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, index) => {
          const stars = Math.min(5, Math.max(1, Number(item.rating) || 5));
          return (
            <figure
              key={`${item.name}-${index}`}
              className={cn("bg-[color:var(--shop-card)] p-4", look.card, radiusClassFor(theme))}
            >
              <div className="flex gap-0.5" style={{ color: "var(--shop-primary)" }}>
                {Array.from({ length: stars }).map((_, starIndex) => (
                  <Star key={starIndex} className="h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
                ))}
              </div>
              {item.text ? <blockquote className={cn("mt-2 text-[12.5px] leading-relaxed", look.muted)}>{item.text}</blockquote> : null}
              {item.name ? <figcaption className={cn("mt-2 text-[11.5px] font-semibold", look.ink)}>{item.name}</figcaption> : null}
            </figure>
          );
        })}
      </div>
    </div>
  );
}

function CtaBlock({ block, theme, onOrder }) {
  const { title, subtitle, label } = block.values;
  const look = lookFor(theme);
  if (!title && !subtitle) return null;
  return (
    <div
      className={cn("px-5 py-8 text-center", radiusClassFor(theme))}
      style={{ backgroundColor: "color-mix(in srgb, var(--shop-primary) 9%, white)" }}
    >
      {title ? <h2 className={cn("text-balance", look.heading, look.ink)}>{title}</h2> : null}
      {subtitle ? <p className={cn("mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed", look.muted)}>{subtitle}</p> : null}
      <button
        type="button"
        onClick={onOrder}
        className={cn("mt-4 px-7 py-3 text-sm font-semibold text-white transition hover:opacity-90", look.btn)}
        style={{ backgroundColor: "var(--shop-primary)" }}
      >
        {label || "اطلب الآن"}
      </button>
    </div>
  );
}

const RENDERERS = {
  images: ImagesBlock,
  video: VideoBlock,
  heading: HeadingBlock,
  text: TextBlock,
  features: FeaturesBlock,
  faq: FaqBlock,
  reviews: ReviewsBlock,
  countdown: CountdownBlock,
  cta: CtaBlock,
};

export default function LandingBlocks({ blocks = [], theme, onOrder }) {
  let headingUsed = false;
  return (
    <>
      {blocks.map((block) => {
        const Component = RENDERERS[block.type];
        if (!Component) return null;
        const isFirst = block.type === "heading" && !headingUsed;
        if (block.type === "heading") headingUsed = true;
        return (
          <section key={block.id} className="container-page py-5 sm:py-6">
            <Component block={block} theme={theme} onOrder={onOrder} isFirst={isFirst} />
          </section>
        );
      })}
    </>
  );
}