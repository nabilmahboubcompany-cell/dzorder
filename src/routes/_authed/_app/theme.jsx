import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutTemplate,
  Loader2,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  Smartphone,
  Star,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  getThemeStudio,
  publishTheme,
  restoreDefaultTheme,
  saveThemeDraft,
  setStorePublished,
} from "@/lib/theme-fns";
import { DEFAULT_COLORS, resolveStoreTheme } from "@/lib/storefront-theme";
import { STORE_TEMPLATES } from "@/lib/store-templates";
import { PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import StorePreview from "@/components/theme/StorePreview";
import TemplateCard from "@/components/theme/TemplateCard";
import ColorPanel from "@/components/theme/ColorPanel";
import FontPanel from "@/components/theme/FontPanel";
import ChromePanel from "@/components/theme/ChromePanel";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/theme")({
  component: ThemeStudioPage,
});

function ThemeStudioPage() {
  const queryClient = useQueryClient();
  const fetchStudio = useServerFn(getThemeStudio);
  const saveDraft = useServerFn(saveThemeDraft);
  const publish = useServerFn(publishTheme);
  const togglePublished = useServerFn(setStorePublished);
  const restore = useServerFn(restoreDefaultTheme);

  const { data, isLoading } = useQuery({ queryKey: ["theme-studio"], queryFn: () => fetchStudio() });
  const [draft, setDraft] = useState(null);
  const [device, setDevice] = useState("desktop");

  useEffect(() => {
    if (!data?.store || draft) return;
    const store = data.store;
    const theme = store.draft_theme || store.theme || "modern_minimal";
    const defaults = DEFAULT_COLORS[theme] || DEFAULT_COLORS.modern_minimal;
    setDraft({
      template: store.draft_template || store.template || STORE_TEMPLATES[0].value,
      theme,
      primary: store.draft_primary_color || store.primary_color || defaults.primary,
      secondary: store.draft_secondary_color || store.secondary_color || defaults.secondary,
      background: store.draft_background_color || store.background_color || defaults.background,
      font: store.draft_font_family || store.font_family || "plex",
      layout: store.draft_card_layout || store.card_layout || "grid",
      corner_style: store.draft_corner_style || store.corner_style || "auto",
      section_spacing: store.draft_section_spacing || store.section_spacing || "comfortable",
      image_ratio: store.draft_image_ratio || store.image_ratio || "auto",
      heading_scale: store.draft_heading_scale || store.heading_scale || "medium",
      appearance: Object.keys(store.draft_appearance || {}).length ? store.draft_appearance : store.appearance || {},
      featured: store.draft_featured_product_ids?.length ? store.draft_featured_product_ids : store.featured_product_ids || [],
    });
  }, [data, draft]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["theme-studio"] });

  const saveMutation = useMutation({
    mutationFn: (payload) => saveDraft({ data: payload }),
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      await saveDraft({ data: payloadFrom(draft) });
      await publish();
    },
    onSuccess: () => {
      toast.success("تم نشر المظهر على متجرك");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر النشر"),
  });

  const publishToggle = useMutation({
    mutationFn: (published) => togglePublished({ data: { published } }),
    onSuccess: (result) => {
      toast.success(result.published ? "تم نشر المتجر" : "تم إخفاء المتجر مؤقتاً");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر التحديث"),
  });

  const restoreMutation = useMutation({
    mutationFn: () => restore(),
    onSuccess: () => {
      const defaults = DEFAULT_COLORS.modern_minimal;
      setDraft({
        template: STORE_TEMPLATES[0].value,
        theme: "modern_minimal",
        primary: defaults.primary,
        secondary: defaults.secondary,
        background: defaults.background,
        font: "plex",
        layout: "grid",
        corner_style: "auto",
        section_spacing: "comfortable",
        image_ratio: "auto",
        heading_scale: "medium",
        appearance: {},
        featured: [],
      });
      toast.success("تمت استعادة المظهر الافتراضي");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر الاستعادة"),
  });

  const previewTheme = useMemo(() => {
    if (!draft) return resolveStoreTheme({});
    return resolveStoreTheme({
      theme: draft.theme,
      template: draft.template,
      primary_color: draft.primary,
      secondary_color: draft.secondary,
      background_color: draft.background,
      font_family: draft.font,
      card_layout: draft.layout,
      corner_style: draft.corner_style,
      section_spacing: draft.section_spacing,
      image_ratio: draft.image_ratio,
      heading_scale: draft.heading_scale,
      appearance: draft.appearance || {},
    });
  }, [draft]);

  const previewProducts = useMemo(() => {
    if (!data?.products) return [];
    const featured = new Set(draft?.featured || []);
    return [...data.products].sort((a, b) => Number(featured.has(b.id)) - Number(featured.has(a.id))).slice(0, 4);
  }, [data, draft]);

  if (isLoading || !data || !draft) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const store = data.store;
  const themes = data.themes || [];
  const fonts = data.fonts || [];
  const templates = data.templates || [];
  const selectedTemplate = templates.find((item) => item.value === draft.template) || templates[0];

  const selectTemplate = (value) => {
    const template = templates.find((item) => item.value === value);
    if (!template) return;
    setDraft({
      ...draft,
      template: template.value,
      primary: template.colors.primary,
      secondary: template.colors.secondary,
      background: template.colors.background,
      font: template.font,
      layout: template.layout,
      // A new template brings its own art direction back.
      corner_style: "auto",
      section_spacing: "comfortable",
      image_ratio: "auto",
      heading_scale: "medium",
      appearance: {},
    });
  };

  const selectTheme = (value) => {
    const defaults = DEFAULT_COLORS[value] || DEFAULT_COLORS.modern_minimal;
    setDraft({ ...draft, theme: value, primary: defaults.primary, secondary: defaults.secondary, background: defaults.background });
  };

  const setAppearance = (key, value) =>
    setDraft({ ...draft, appearance: { ...(draft.appearance || {}), [key]: value } });

  const changeColor = (scope, key, value) =>
    scope === "core" ? setDraft({ ...draft, [key]: value }) : setAppearance(key, value);

  const changeFont = (key, value) =>
    key === "heading" ? setAppearance("heading_font", value) : setDraft({ ...draft, font: value });

  const changeChrome = (key, value) =>
    key === "layout" ? setDraft({ ...draft, layout: value }) : setAppearance(key, value);

  const toggleFeatured = (productId) => {
    const has = draft.featured.includes(productId);
    if (!has && draft.featured.length >= 12) return toast.error("يمكن تمييز 12 منتجاً كحد أقصى");
    setDraft({ ...draft, featured: has ? draft.featured.filter((id) => id !== productId) : [...draft.featured, productId] });
  };

  const saveOnly = async () => {
    try {
      await saveMutation.mutateAsync(payloadFrom(draft));
      toast.success("تم حفظ المسودة");
    } catch (error) {
      toast.error(error?.message || "تعذّر الحفظ");
    }
  };

  return (
    <div>
      <PageHeader
        title="مظهر المتجر"
        description={store.is_published ? "متجرك منشور ويراه الزبائن" : "متجرك مخفي حالياً عن الزبائن"}
        action={
          <>
            <Button asChild variant="outline" className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium hover:bg-paper-2">
              <Link to="/studio">
                <LayoutTemplate className="h-4 w-4" /> تحرير أقسام الصفحة
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium hover:bg-paper-2">
              <a href={`/shop/${store.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4" /> عرض المتجر
              </a>
            </Button>
            <Button
              variant="outline"
              className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium hover:bg-paper-2"
              onClick={() => publishToggle.mutate(!store.is_published)}
              disabled={publishToggle.isPending}
            >
              {store.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {store.is_published ? "إخفاء المتجر" : "نشر المتجر"}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.02fr_0.98fr]">
        <div className="space-y-4">
          <Panel>
            <PanelHeader
              title="قوالب المتجر"
              description="اختر قالباً ثم عدّل الألوان والخط وشكل البطاقات كما تريد"
              action={<span className="text-[11px] text-muted-foreground">{templates.length} قوالب</span>}
            />
            <div className="p-3 sm:p-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {templates.map((template) => (
                  <TemplateCard
                    key={template.value}
                    template={template}
                    active={draft.template === template.value}
                    onSelect={() => selectTemplate(template.value)}
                  />
                ))}
              </div>

              {selectedTemplate ? (
                <div className="mt-3 rounded-md border border-border bg-paper-2/60 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-md bg-accent text-accent-foreground">
                      <LayoutTemplate className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                    <p className="text-[12.5px] font-semibold text-foreground">{selectedTemplate.label}</p>
                    <span className="rounded-full bg-card px-2 py-0.5 text-[10px] text-muted-foreground">
                      {selectedTemplate.origin}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{selectedTemplate.description}</p>
                </div>
              ) : null}
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title="ألوان جاهزة"
              description="لوحة ألوان كاملة تطبّق على الخلفية والأزرار والنصوص"
              action={<Palette className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />}
            />
            <div className="grid gap-2 p-3 sm:grid-cols-3 sm:p-4">
              {themes.map((theme) => {
                const active = draft.theme === theme.value;
                return (
                  <button
                    key={theme.value}
                    type="button"
                    onClick={() => selectTheme(theme.value)}
                    className={cn(
                      "rounded-md border p-3 text-right transition-colors",
                      active ? "border-primary bg-accent/60" : "border-border bg-card hover:border-primary/40",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-foreground">{theme.label}</span>
                      {active ? <Check className="h-3.5 w-3.5 text-primary" strokeWidth={3} /> : null}
                    </div>
                    <span className="mt-1.5 block h-1.5 w-10 rounded-full" style={{ backgroundColor: theme.accent }} />
                    <p className="mt-1.5 line-clamp-3 text-[10.5px] leading-relaxed text-muted-foreground">
                      {theme.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </Panel>

          <ColorPanel
            colors={{ primary: draft.primary, secondary: draft.secondary, background: draft.background }}
            appearance={draft.appearance || {}}
            onChange={changeColor}
          />

          <FontPanel
            font={draft.font}
            headingFont={draft.appearance?.heading_font || "auto"}
            onChange={changeFont}
          />

          <ChromePanel value={draft} onChange={changeChrome} />

          <Panel>
            <PanelHeader
              title="منتجات مميزة"
              description="تظهر أولاً في واجهة المتجر وصفحات القوالب"
              action={<span className="text-[11px] text-muted-foreground">{draft.featured.length}/12</span>}
            />
            <div className="max-h-56 space-y-1.5 overflow-y-auto p-3 sm:p-4">
              {data.products.length === 0 ? (
                <p className="text-[12px] text-muted-foreground">أضف منتجات أولاً.</p>
              ) : (
                data.products.map((product) => {
                  const selected = draft.featured.includes(product.id);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => toggleFeatured(product.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-right text-[12px] transition-colors",
                        selected
                          ? "border-primary bg-accent text-accent-foreground"
                          : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                      )}
                    >
                      <span className="truncate">{product.name}</span>
                      <Star className={cn("h-3.5 w-3.5 shrink-0", selected ? "fill-primary text-primary" : "text-line-strong")} />
                    </button>
                  );
                })
              )}
            </div>
          </Panel>
        </div>

        <div className="xl:sticky xl:top-20 xl:self-start">
          <Panel>
            <PanelHeader
              title="معاينة مباشرة"
              description="كل تغيير يظهر هنا فوراً قبل النشر"
              action={
                <div className="flex items-center gap-1 rounded-md border border-border bg-paper-2 p-0.5">
                  <button
                    type="button"
                    onClick={() => setDevice("desktop")}
                    aria-label="معاينة الحاسوب"
                    className={cn(
                      "grid h-6 w-6 place-items-center rounded transition-colors",
                      device === "desktop" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDevice("mobile")}
                    aria-label="معاينة الهاتف"
                    className={cn(
                      "grid h-6 w-6 place-items-center rounded transition-colors",
                      device === "mobile" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                  </button>
                </div>
              }
            />
            <div className="p-3">
              <div className={cn("mx-auto transition-all duration-300", device === "mobile" ? "max-w-[360px]" : "w-full")}>
                <StorePreview
                  store={store}
                  theme={previewTheme}
                  products={previewProducts}
                  compact={device === "mobile"}
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  className="h-9 flex-1 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
                  onClick={() => publishMutation.mutate()}
                  disabled={publishMutation.isPending}
                >
                  {publishMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  نشر التغييرات
                </Button>
                <Button
                  variant="outline"
                  className="h-9 gap-2 rounded-md border-border text-[12.5px] font-medium hover:bg-paper-2"
                  onClick={saveOnly}
                  disabled={saveMutation.isPending}
                >
                  {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  حفظ المسودة
                </Button>
                <Button
                  variant="outline"
                  className="h-9 gap-2 rounded-md border-border text-[12.5px] font-medium hover:bg-paper-2"
                  onClick={() => restoreMutation.mutate()}
                  disabled={restoreMutation.isPending}
                >
                  <RotateCcw className="h-4 w-4" />
                  استعادة
                </Button>
              </div>
              <p className="mt-2 text-center text-[10.5px] text-muted-foreground">
                «حفظ المسودة» يبقي التغييرات لك فقط، و«نشر التغييرات» يطبّقها على المتجر.
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function payloadFrom(draft) {
  return {
    theme: draft.theme,
    template: draft.template,
    primary_color: draft.primary,
    secondary_color: draft.secondary,
    background_color: draft.background,
    font_family: draft.font,
    card_layout: draft.layout,
    corner_style: draft.corner_style || "auto",
    section_spacing: draft.section_spacing || "comfortable",
    image_ratio: draft.image_ratio || "auto",
    heading_scale: draft.heading_scale || "medium",
    appearance: draft.appearance || {},
    featured_product_ids: draft.featured,
  };
}