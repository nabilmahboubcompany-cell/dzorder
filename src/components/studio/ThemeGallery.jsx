import { useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import ThemeMiniPreview from "@/components/studio/ThemeMiniPreview";
import { THEME_PRESETS, presetMeta } from "@/lib/store-design";
import { cn } from "@/lib/utils";

// مكتبة السمات: خمس سمات جاهزة مع معاينة قبل التطبيق، سجل، وسمة مخصصة.
export default function ThemeGallery({ current, themes = [], onApplyPreset, onApplySaved, onSaveCustom, busy }) {
  const [preview, setPreview] = useState(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [name, setName] = useState("");

  const tokens = preview?.kind === "preset" ? preview.preset.tokens : preview?.theme?.tokens || {};
  const label = preview?.kind === "preset" ? preview.preset.name : preview?.theme?.name || "";

  const apply = async () => {
    if (!preview) return;
    if (preview.kind === "preset") await onApplyPreset(preview.preset.value);
    else await onApplySaved(preview.theme.id);
    setPreview(null);
  };

  const saveCustom = async () => {
    const clean = name.trim();
    if (clean.length < 2) return;
    await onSaveCustom(clean);
    setName("");
    setCustomOpen(false);
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="text-[11.5px] font-semibold text-foreground">سمات جاهزة</p>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted-foreground">
          اضغط سمة لمعاينتها قبل التطبيق — الألوان والخط والزوايا تُطبَّق على كل صفحات المتجر.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {THEME_PRESETS.map((preset) => {
          const active = current === preset.name;
          return (
            <button
              key={preset.value}
              type="button"
              onClick={() => setPreview({ kind: "preset", preset })}
              className={cn(
                "rounded-md border p-1.5 text-start transition-colors",
                active ? "border-primary bg-accent" : "border-border bg-card hover:border-primary/40",
              )}
            >
              <ThemeMiniPreview tokens={preset.tokens} name={preset.name} />
              <span className="mt-1.5 flex items-center justify-between gap-1">
                <span className="truncate text-[11px] font-semibold text-foreground">{preset.name}</span>
                {active ? <Check className="h-3 w-3 shrink-0 text-primary" /> : null}
              </span>
              <span className="mt-0.5 flex gap-1">
                {preset.swatch.map((color) => (
                  <span key={color} className="h-2 w-2 rounded-full border border-black/10" style={{ backgroundColor: color }} />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" className="h-8 flex-1 gap-1.5 text-[11.5px]" onClick={() => setCustomOpen(true)}>
          <Sparkles className="h-3.5 w-3.5" /> سمة من تصميمي
        </Button>
      </div>

      {themes.length ? (
        <div>
          <p className="mb-1.5 text-[11.5px] font-semibold text-foreground">سجل السمات</p>
          <ul className="space-y-1">
            {themes.slice(0, 8).map((theme) => (
              <li key={theme.id} className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1.5">
                <span className="flex gap-0.5">
                  {["primary", "secondary", "background", "text"].map((key) => (
                    <span
                      key={key}
                      className="h-2.5 w-2.5 rounded-full border border-black/10"
                      style={{ backgroundColor: theme.tokens?.[key] || "#e5e7eb" }}
                    />
                  ))}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-medium text-foreground">{theme.name}</span>
                  <span className="num block text-[9.5px] text-muted-foreground">
                    {String(theme.applied_at || "").slice(0, 10)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setPreview({ kind: "saved", theme })}
                  className="rounded px-2 py-1 text-[10.5px] font-semibold text-primary hover:bg-accent"
                >
                  تطبيق
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <Dialog open={Boolean(preview)} onOpenChange={(open) => (open ? null : setPreview(null))}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>معاينة السمة: {label}</DialogTitle>
          </DialogHeader>
          <ThemeMiniPreview tokens={tokens} name={label} className="shadow-sm" />
          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            {preview?.kind === "preset" ? preview.preset.description : presetMeta(preview?.theme?.note)?.description || "سمة محفوظة من تصميمك."}
          </p>
          <DialogFooter>
            <Button variant="ghost" className="h-9 text-[12px]" onClick={() => setPreview(null)}>
              إلغاء
            </Button>
            <Button className="h-9 gap-1.5 text-[12px]" onClick={apply} disabled={busy}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} تطبيق السمة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={customOpen} onOpenChange={setCustomOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>سمة مخصصة من تصميمك الحالي</DialogTitle>
          </DialogHeader>
          <Input
            placeholder="اسم السمة"
            value={name}
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
            className="h-9 text-[12px]"
          />
          <DialogFooter>
            <Button variant="ghost" className="h-9 text-[12px]" onClick={() => setCustomOpen(false)}>
              إلغاء
            </Button>
            <Button className="h-9 text-[12px]" onClick={saveCustom} disabled={busy || name.trim().length < 2}>
              حفظ السمة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}