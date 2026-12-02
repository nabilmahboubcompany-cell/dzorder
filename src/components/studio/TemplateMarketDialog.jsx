import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { applyPreset, applyTemplate, getTemplateGallery } from "@/lib/templates-fns";
import { defaultDocument } from "@/lib/theme-sections";
import PageCanvas from "@/components/studio/PageCanvas";
import TemplateTools from "@/components/templates/TemplateTools";
import { resolveStoreTheme } from "@/lib/storefront-theme";
import { storeT } from "@/lib/storefront-i18n";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TABS = [
  { value: "templates", label: "قوالب جاهزة" },
  { value: "presets", label: "قوالبي المحفوظة" },
  { value: "json", label: "استيراد وتصدير" },
];

export default function TemplateMarketDialog({ open, onOpenChange, surface = "home", onApplied }) {
  const queryClient = useQueryClient();
  const fetchGallery = useServerFn(getTemplateGallery);
  const apply = useServerFn(applyTemplate);
  const applySaved = useServerFn(applyPreset);
  const [tab, setTab] = useState("templates");
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["template-gallery", surface],
    queryFn: () => fetchGallery({ data: { surface } }),
    enabled: open,
  });

  const template = useMemo(
    () => data?.templates.find((item) => item.value === selected) || data?.templates[0] || null,
    [data?.templates, selected],
  );

  const previewStore = useMemo(() => {
    if (!data?.store) return null;
    if (!template) return data.store;
    return {
      ...data.store,
      template: template.value,
      primary_color: template.colors.primary,
      secondary_color: template.colors.secondary,
      background_color: template.colors.background,
      font_family: template.font,
      card_layout: template.layout,
      corner_style: template.radius,
    };
  }, [data?.store, template]);

  const previewSections = useMemo(() => {
    if (!data) return [];
    return template ? defaultDocument(surface, template.value).sections : data.document || [];
  }, [data, template, surface]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["template-gallery"] });

  const applyNow = async (mode) => {
    if (!template) return;
    setBusy(true);
    try {
      await apply({ data: { template: template.value, surface, mode } });
      await queryClient.invalidateQueries();
      toast.success(mode === "all" ? `تم تطبيق قالب ${template.label} بالكامل` : `تم تطبيق أقسام ${template.label}`);
      onApplied?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error?.message || "تعذر تطبيق القالب");
    } finally {
      setBusy(false);
    }
  };

  const applyOnePreset = async (preset) => {
    setBusy(true);
    try {
      await applySaved({ data: { preset_id: preset.id, surface: preset.surface || surface, mode: "all" } });
      await queryClient.invalidateQueries();
      toast.success(`تم تطبيق «${preset.name}»`);
      onApplied?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error?.message || "تعذر تطبيق القالب");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl">
        <DialogHeader>
          <DialogTitle>سوق القوالب</DialogTitle>
          <DialogDescription>
            معاينة كاملة لكل قالب ثم تطبيقه بنقرة على {surface === "product" ? "صفحة المنتج" : surface === "landing" ? "صفحة الهبوط" : "الصفحة الرئيسية"}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-1.5">
          {TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setTab(item.value)}
              className={cn(
                "rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
                tab === item.value
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "json" ? (
          <TemplateTools surface={surface} presets={data?.presets || []} onApplied={refresh} />
        ) : isLoading || !data ? (
          <div className="grid place-items-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : tab === "templates" ? (
          <div className="grid max-h-[68vh] gap-4 overflow-y-auto pe-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            <div className="grid gap-2 sm:grid-cols-2">
              {data.templates.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setSelected(item.value)}
                  className={cn(
                    "rounded-lg border p-2.5 text-right transition-colors",
                    template?.value === item.value
                      ? "border-primary bg-accent/40"
                      : "border-border bg-card hover:border-primary/40",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12.5px] font-semibold text-foreground">{item.label}</p>
                    {template?.value === item.value ? <Check className="h-3.5 w-3.5 text-primary" /> : null}
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-muted-foreground">{item.origin}</p>
                  <div className="mt-1.5 flex gap-1">
                    {[item.colors.primary, item.colors.secondary, item.colors.background].map((color) => (
                      <span key={color} className="h-3 w-3 rounded-full border border-black/10" style={{ background: color }} />
                    ))}
                  </div>
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <div className="max-h-[46vh] overflow-y-auto rounded-lg border border-border bg-paper-2 p-2">
                <div className="mx-auto overflow-hidden rounded-md border border-border bg-white">
                  <PageCanvas
                    sections={previewSections}
                    surface={surface}
                    ctx={{}}
                    store={previewStore}
                    products={data.products}
                    categories={data.categories}
                    theme={resolveStoreTheme(previewStore || {})}
                  />
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">{template?.description}</p>
              <div className="flex flex-wrap gap-2">
                <Button className="h-9 gap-1.5 text-[12px]" onClick={() => applyNow("all")} disabled={busy || !template}>
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} تطبيق كامل (ألوان + أقسام)
                </Button>
                <Button variant="outline" className="h-9 text-[12px]" onClick={() => applyNow("sections")} disabled={busy || !template}>
                  الأقسام فقط
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-h-[62vh] space-y-2 overflow-y-auto pe-1">
            {data.presets.length === 0 ? (
              <p className="rounded-md border border-dashed border-line-strong bg-paper-2/60 px-3 py-8 text-center text-[12px] text-muted-foreground">
                لا توجد قوالب محفوظة بعد. احفظ تصميمك كقالب من المحرر ليظهر هنا.
              </p>
            ) : (
              data.presets.map((preset) => (
                <div key={preset.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-foreground">{preset.name}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                      {preset.sections_count} أقسام · {preset.source === "imported" ? "مستورد" : "مخصص"}
                    </p>
                  </div>
                  <Button className="h-8 text-[11.5px]" onClick={() => applyOnePreset(preset)} disabled={busy}>
                    تطبيق
                  </Button>
                </div>
              ))
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}