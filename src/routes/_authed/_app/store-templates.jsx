import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckCircle2, ExternalLink, Loader2, Palette } from "lucide-react";
import { getTemplateGallery, applyTemplate, resetSection } from "@/lib/templates-fns";
import { defaultDocument } from "@/lib/theme-sections";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import TemplateCard from "@/components/templates/TemplateCard";
import TemplatePreview from "@/components/templates/TemplatePreview";
import TemplateTools from "@/components/templates/TemplateTools";
import DemoContentPanel from "@/components/templates/DemoContentPanel";

export const Route = createFileRoute("/_authed/_app/store-templates")({
  component: StoreTemplatesPage,
});

const SURFACES = [
  { value: "home", label: "الصفحة الرئيسية" },
  { value: "product", label: "صفحة المنتج" },
  { value: "landing", label: "صفحة الهبوط" },
];

function StoreTemplatesPage() {
  const queryClient = useQueryClient();
  const fetchGallery = useServerFn(getTemplateGallery);
  const apply = useServerFn(applyTemplate);
  const reset = useServerFn(resetSection);
  const [surface, setSurface] = useState("home");
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["template-gallery", surface],
    queryFn: () => fetchGallery({ data: { surface } }),
  });

  const previewStore = useMemo(() => {
    if (!data?.store) return null;
    if (!previewTemplate) return data.store;
    return {
      ...data.store,
      template: previewTemplate.value,
      primary_color: previewTemplate.colors.primary,
      secondary_color: previewTemplate.colors.secondary,
      background_color: previewTemplate.colors.background,
      font_family: previewTemplate.font,
      card_layout: previewTemplate.layout,
      corner_style: previewTemplate.radius,
    };
  }, [data?.store, previewTemplate]);

  const previewSections = useMemo(() => {
    if (!data) return [];
    if (!previewTemplate) return data.document || [];
    return defaultDocument(surface, previewTemplate.value).sections;
  }, [data, previewTemplate, surface]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["template-gallery"] });

  const applyNow = async (template, mode) => {
    setBusy(true);
    try {
      await apply({ data: { template: template.value, surface, mode } });
      await queryClient.invalidateQueries();
      setPreviewTemplate(null);
      toast.success(mode === "all" ? `تم تطبيق قالب ${template.label} بالكامل` : `تم تطبيق أقسام ${template.label}`);
    } catch (error) {
      toast.error(error?.message || "تعذر تطبيق القالب");
    } finally {
      setBusy(false);
    }
  };

  const resetOne = async (section) => {
    try {
      await reset({ data: { section_id: section.id, surface } });
      await refresh();
      toast.success("تمت إعادة ضبط القسم");
    } catch (error) {
      toast.error(error?.message || "تعذر إعادة الضبط");
    }
  };

  if (isLoading || !data) {
    return <div className="grid place-items-center py-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  return (
    <div>
      <PageHeader
        title="القوالب والتصميم"
        description="معاينة حقيقية لكل قالب قبل التطبيق — كامل الصفحة أو الأقسام فقط."
        action={
          <div className="flex items-center gap-2">
            <Select value={surface} onValueChange={(value) => { setSurface(value); setPreviewTemplate(null); }}>
              <SelectTrigger className="h-9 w-[160px] text-[12px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {SURFACES.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button asChild variant="outline" className="h-9 gap-1.5 text-[12px]">
              <Link to="/thank-you"><CheckCircle2 className="h-3.5 w-3.5" /> صفحة الشكر</Link>
            </Button>
            <Button asChild variant="outline" className="h-9 gap-1.5 text-[12px]">
              <a href={`/shop/${data.store.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5" /> معاينة المتجر
              </a>
            </Button>
            <Button asChild variant="outline" className="h-9 gap-1.5 text-[12px]">
              <Link to="/theme"><Palette className="h-3.5 w-3.5" /> استوديو الهوية</Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="grid gap-3 sm:grid-cols-2">
          {data.templates.map((template) => (
            <TemplateCard
              key={template.value}
              template={template}
              active={data.store.template === template.value}
              previewing={previewTemplate?.value === template.value}
              onPreview={setPreviewTemplate}
              onApply={applyNow}
            />
          ))}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold text-foreground">
              {previewTemplate ? `معاينة ${previewTemplate.label}` : "صفحتك الحالية"}
            </p>
            {previewTemplate ? (
              <Button type="button" variant="ghost" size="sm" className="h-7 text-[11px]" onClick={() => setPreviewTemplate(null)}>
                رجوع للحالية
              </Button>
            ) : null}
          </div>
          <TemplatePreview
            store={previewStore}
            sections={previewSections}
            products={data.products}
            categories={data.categories || []}
            surface={surface}
            sectionLabels={data.section_labels}
            onReset={previewTemplate ? null : resetOne}
          />
          <DemoContentPanel onChanged={refresh} />
          <TemplateTools surface={surface} presets={data.presets} onApplied={refresh} />
          {busy ? <p className="text-[11px] text-muted-foreground">جارٍ التطبيق…</p> : null}
        </div>
      </div>
    </div>
  );
}