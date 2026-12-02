import { Check, Copy, Eye, Pencil, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import ThemeMiniStore from "@/components/theme/market/ThemeMiniStore";
import { fontLabel } from "@/lib/theme-labels";
import { cn } from "@/lib/utils";

export default function ThemeCard({ theme, tokens, active, busy, onPreview, onApply, onCopy, onEdit }) {
  const palette = tokens?.palette || {};
  const swatches = [palette.primary, palette.secondary, palette.background, palette.surface, palette.text, palette.border].filter(Boolean);

  return (
    <article className={cn("flex flex-col overflow-hidden rounded-lg border bg-card", active ? "border-primary" : "border-border")}>
      <div className="p-3 pb-0">
        <ThemeMiniStore tokens={tokens} name={theme.name} />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-display text-[14.5px] font-semibold text-foreground">{theme.name}</h3>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {theme.mood || (theme.source === "custom" ? "سمة مخصّصة" : "سمة جاهزة")}
              {theme.tone ? ` · ${theme.tone === "dark" ? "غامقة" : "فاتحة"}` : ""}
              {theme.style ? ` · ${theme.style === "classic" ? "كلاسيكية" : "حديثة"}` : ""}
            </p>
          </div>
          {active ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[10.5px] font-semibold text-accent-foreground">
              <Check className="h-3 w-3" /> نشطة
            </span>
          ) : null}
        </div>

        <p className="line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground">{theme.description || "سمة محفوظة قابلة للتعديل."}</p>

        <div className="flex items-center gap-1">
          {swatches.map((color, index) => (
            <span
              key={`${color}-${index}`}
              className="h-4 w-4 rounded-full border border-border"
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
          <span className="ms-auto truncate text-[10.5px] text-muted-foreground">
            {fontLabel(tokens?.fonts?.heading)} / {fontLabel(tokens?.fonts?.body)}
          </span>
        </div>

        <div className="mt-auto flex items-center gap-1.5 pt-1">
          <Button size="sm" className="h-8 flex-1 text-[11.5px]" onClick={onApply} disabled={busy || active}>
            {active ? "مطبّقة" : "تطبيق"}
          </Button>
          <Button size="sm" variant="outline" className="h-8 px-2" onClick={onPreview} aria-label="معاينة">
            <Eye className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="outline" className="h-8 px-2" onClick={onCopy} aria-label="نسخ وتعديل" disabled={busy}>
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="outline" className="h-8 px-2" onClick={onEdit} aria-label="تعديل" disabled={busy}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        </div>
        {theme.source === "custom" ? (
          <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <Sparkles className="h-3 w-3" /> مشتقة من {theme.derived_from ? "سمة أخرى" : "سمة جاهزة"}
          </p>
        ) : null}
      </div>
    </article>
  );
}