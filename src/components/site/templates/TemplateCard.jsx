import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { mediaFor } from "@/lib/template-media";

export default function TemplateCard({ template }) {
  const { cover, niche } = mediaFor(template.value);
  const { primary, secondary, background } = template.colors;

  return (
    <article className="group overflow-hidden rounded-xl border border-border bg-card transition-all duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md">
      <div className="relative aspect-[16/10] overflow-hidden bg-paper-2">
        <img
          src={cover}
          alt={`قالب ${template.label} — ${template.origin}`}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
        <div className="absolute inset-x-3.5 bottom-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="font-display text-[16px] font-bold leading-tight text-white">{template.label}</p>
            <p className="mt-0.5 truncate text-[10.5px] text-white/70">{template.origin}</p>
          </div>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-black/35 p-1.5 backdrop-blur">
            {[primary, secondary, background].map((color) => (
              <span
                key={color}
                className="h-2.5 w-2.5 rounded-full ring-1 ring-white/40"
                style={{ backgroundColor: color }}
              />
            ))}
          </span>
        </div>
      </div>

      <div className="px-4 py-3.5">
        <p className="line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">{template.description}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="chip-neutral rounded-full px-2 py-0.5 text-[10.5px] font-medium">{niche}</span>
          <Link
            to="/register"
            className="group/link inline-flex items-center gap-1 text-[12px] font-semibold text-foreground"
          >
            استعمل القالب
            <ArrowLeft className="h-3.5 w-3.5 text-primary transition-transform group-hover/link:-translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}