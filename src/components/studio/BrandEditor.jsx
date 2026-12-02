import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link2, Loader2, Palette, Plus, Save, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getBrandStudio, saveBrand } from "@/lib/brand-fns";
import { resolveStoreTheme } from "@/lib/storefront-theme";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import ImageUploader from "@/components/media/ImageUploader";
import StorePreview from "@/components/theme/StorePreview";
import TemplateCard from "@/components/theme/TemplateCard";
import AppearanceControls from "@/components/theme/AppearanceControls";
import LandingFormSettings from "@/components/landing/LandingFormSettings";
import { cn } from "@/lib/utils";

const COLOR_FIELDS = [
  { key: "primary_color", label: "اللون الأساسي", hint: "الأزرار والشعار والعناصر البارزة" },
  { key: "secondary_color", label: "اللون الثانوي", hint: "الترويسة والتذييل والنصوص الداكنة" },
  { key: "background_color", label: "لون الخلفية", hint: "خلفية صفحات المتجر" },
];

function ColorField({ label, hint, value, onChange }) {
  const safe = /^#[0-9a-fA-F]{6}$/.test(value || "") ? value : "#111318";
  return (
    <div>
      <Label className="text-[12px] font-medium text-foreground">{label}</Label>
      <div className="mt-1.5 flex items-center gap-2">
        <label className="relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-md border border-border">
          <span className="absolute inset-0" style={{ backgroundColor: safe }} />
          <input
            type="color"
            value={safe}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
            className="absolute inset-0 cursor-pointer opacity-0"
            aria-label={label}
          />
        </label>
        <Input
          value={value || ""}
          onChange={(event) => onChange(event.target.value.trim())}
          placeholder="#111318"
          dir="ltr"
          className="h-9 font-mono text-[12px]"
        />
      </div>
      {hint ? <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function ChoiceRow({ label, options, value, onChange }) {
  return (
    <div>
      <Label className="text-[12px] font-medium text-foreground">{label}</Label>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
              value === option.value
                ? "border-primary bg-accent text-accent-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function BrandEditor() {
  const fetchStudio = useServerFn(getBrandStudio);
  const save = useServerFn(saveBrand);

  const { data, isLoading, refetch } = useQuery({ queryKey: ["brand-studio"], queryFn: () => fetchStudio() });
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.store) setForm({ ...data.store });
  }, [data?.store?.id]);

  const previewTheme = useMemo(() => resolveStoreTheme(form || {}), [form]);

  if (isLoading || !data || !form) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const activeTemplate = data.templates.find((template) => template.value === form.template) || data.templates[0];

  const navLinks = Array.isArray(form.nav_links) ? form.nav_links : [];
  const setNavLink = (index, patch) =>
    set(
      "nav_links",
      navLinks.map((link, position) => (position === index ? { ...link, ...patch } : link)),
    );
  const addNavLink = () => set("nav_links", [...navLinks, { label: "", url: "" }]);
  const removeNavLink = (index) => set("nav_links", navLinks.filter((_, position) => position !== index));

  const submit = async () => {
    setSaving(true);
    try {
      await save({
        data: {
          name: form.name,
          description: form.description,
          logo_url: form.logo_url,
          banner_url: form.banner_url,
          nav_links: navLinks.filter((link) => link.label?.trim() && link.url?.trim()),
          product_form: form.product_form,
          button_shape: form.button_shape || "auto",
          checkout_mode: form.checkout_mode || "cart",
          quick_checkout_enabled: form.quick_checkout_enabled !== false,
          quantity_selector_enabled: form.quantity_selector_enabled !== false,
          template: form.template,
          primary_color: form.primary_color,
          secondary_color: form.secondary_color,
          background_color: form.background_color,
          font_family: form.font_family || activeTemplate.font,
          card_layout: form.card_layout || activeTemplate.layout,
          header_style: form.header_style || "auto",
          corner_style: form.corner_style || "auto",
          section_spacing: form.section_spacing || "comfortable",
          image_ratio: form.image_ratio || "auto",
          heading_scale: form.heading_scale || "medium",
          announcement_text: form.announcement_text,
          announcement_enabled: !!form.announcement_enabled,
        },
      });
      toast.success("تم حفظ هوية متجرك ونشرها");
      refetch();
    } catch (error) {
      toast.error(error?.message || "تعذّر الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_0.95fr]">
      <div className="space-y-3">
        <Panel>
          <PanelHeader
            title="هوية المتجر"
            description="الاسم، الشعار والنبذة التي تظهر في الترويسة والتذييل"
            action={
              <Button
                onClick={submit}
                disabled={saving}
                className="h-9 gap-1.5 rounded-md px-3 text-[12px] font-semibold"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                حفظ ونشر
              </Button>
            }
          />
          <div className="space-y-4 p-3 sm:p-4">
            <div>
              <Label className="text-[12px] font-medium text-foreground">شعار المتجر</Label>
              <div className="mt-1.5">
                <ImageUploader
                  value={form.logo_url ? [form.logo_url] : []}
                  onChange={(next) => set("logo_url", next[0] || "")}
                  max={1}
                  hint="صورة مربّعة أو شفافة بصيغة PNG — تظهر في ترويسة المتجر."
                />
              </div>
            </div>
            <div>
              <Label className="text-[12px] font-medium text-foreground">بانر المتجر</Label>
              <div className="mt-1.5">
                <ImageUploader
                  value={form.banner_url ? [form.banner_url] : []}
                  onChange={(next) => set("banner_url", next[0] || "")}
                  max={1}
                  hint="صورة عريضة (1600×600) تظهر أعلى الصفحة الرئيسية."
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-[12px] font-medium text-foreground">اسم المتجر</Label>
                <Input
                  value={form.name || ""}
                  onChange={(event) => set("name", event.target.value)}
                  maxLength={60}
                  className="mt-1.5 h-9 text-[12.5px]"
                />
              </div>
              <div>
                <Label className="text-[12px] font-medium text-foreground">نص الشريط العلوي</Label>
                <Input
                  value={form.announcement_text || ""}
                  onChange={(event) => set("announcement_text", event.target.value)}
                  maxLength={120}
                  placeholder="توصيل لكل الولايات · الدفع عند الاستلام"
                  className="mt-1.5 h-9 text-[12.5px]"
                />
                <label className="mt-2 flex items-center gap-2 text-[11.5px] text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={!!form.announcement_enabled}
                    onChange={(event) => set("announcement_enabled", event.target.checked)}
                    className="h-3.5 w-3.5 rounded border-input accent-primary"
                  />
                  إظهار الشريط أعلى المتجر
                </label>
              </div>
            </div>
            <div>
              <Label className="text-[12px] font-medium text-foreground">نبذة المتجر</Label>
              <Textarea
                value={form.description || ""}
                onChange={(event) => set("description", event.target.value)}
                maxLength={300}
                rows={3}
                className="mt-1.5 text-[12.5px]"
              />
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="الألوان والخط" description="كل ألوان القالب وخطّه تحت سيطرتك" />
          <div className="space-y-4 p-3 sm:p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {COLOR_FIELDS.map((field) => (
                <ColorField
                  key={field.key}
                  label={field.label}
                  hint={field.hint}
                  value={form[field.key]}
                  onChange={(value) => set(field.key, value)}
                />
              ))}
            </div>
            <ChoiceRow
              label="الخط"
              options={data.fonts.map((font) => ({ value: font.value, label: font.label }))}
              value={form.font_family || activeTemplate.font}
              onChange={(value) => set("font_family", value)}
            />
            <ChoiceRow
              label="شكل بطاقات المنتجات"
              options={data.layouts}
              value={form.card_layout || activeTemplate.layout}
              onChange={(value) => set("card_layout", value)}
            />
            <ChoiceRow
              label="شكل الترويسة"
              options={data.headerStyles}
              value={form.header_style || "auto"}
              onChange={(value) => set("header_style", value)}
            />
            <ChoiceRow
              label="شكل الأزرار"
              options={data.buttonShapes}
              value={form.button_shape || "auto"}
              onChange={(value) => set("button_shape", value)}
            />
            <ChoiceRow
              label="طريقة الشراء"
              options={data.checkoutModes}
              value={form.checkout_mode || "cart"}
              onChange={(value) => set("checkout_mode", value)}
            />
            <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[12px] font-medium text-foreground">نموذج الطلب في صفحة المنتج</p>
                  <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
                    الزبون يطلب من نفس الصفحة. أوقفه ليطلب من صفحة السلة فقط.
                  </p>
                </div>
                <Switch
                  checked={form.quick_checkout_enabled !== false}
                  onCheckedChange={(value) => set("quick_checkout_enabled", value)}
                />
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-border pt-2">
                <div>
                  <p className="text-[12px] font-medium text-foreground">محدّد الكمية</p>
                  <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
                    أزرار زيادة ونقصان الكمية في صفحة المنتج.
                  </p>
                </div>
                <Switch
                  checked={form.quantity_selector_enabled !== false}
                  onCheckedChange={(value) => set("quantity_selector_enabled", value)}
                />
              </div>
            </div>
            <div className="border-t border-border pt-4">
              <AppearanceControls value={form} onChange={(key, value) => set(key, value)} />
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="القائمة المنسدلة"
            description="روابط تظهر داخل قائمة «المزيد» في ترويسة المتجر — رابط داخلي مثل /shop/اسم-متجر أو رابط خارجي."
            action={<Link2 className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />}
          />
          <div className="space-y-2 p-3 sm:p-4">
            {navLinks.length ? (
              navLinks.map((link, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    value={link.label || ""}
                    onChange={(event) => setNavLink(index, { label: event.target.value })}
                    placeholder="اسم الرابط"
                    maxLength={20}
                    className="h-9 w-32 text-[12px]"
                  />
                  <Input
                    value={link.url || ""}
                    onChange={(event) => setNavLink(index, { url: event.target.value })}
                    placeholder="/shop/متجري أو https://…"
                    dir="ltr"
                    maxLength={300}
                    className="h-9 flex-1 text-[12px]"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeNavLink(index)}
                    className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                    aria-label="حذف الرابط"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-[11.5px] text-muted-foreground">لا توجد روابط بعد. أضف حتى 6 روابط.</p>
            )}
            {navLinks.length < 6 ? (
              <Button type="button" variant="outline" size="sm" onClick={addNavLink} className="h-8 gap-1.5 text-[11.5px]">
                <Plus className="h-3.5 w-3.5" /> إضافة رابط
              </Button>
            ) : null}
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="القالب"
            description="القالب يحدد بنية الواجهة والبطاقات — ويمكنك تغييره في أي وقت"
            action={<Palette className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />}
          />
          <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-3 sm:p-4">
            {data.templates.map((template) => (
              <TemplateCard
                key={template.value}
                template={template}
                active={form.template === template.value}
                onSelect={() => set("template", template.value)}
              />
            ))}
          </div>
        </Panel>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5" /> التعديلات تظهر على متجرك بعد الحفظ مباشرة.
          </p>
          <Button onClick={submit} disabled={saving} size="sm" className="h-8 rounded-md px-3 text-[11.5px] font-semibold">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            حفظ
          </Button>
        </div>
      </div>

      <div className="xl:sticky xl:top-20 xl:self-start">
        <Panel>
          <PanelHeader title="معاينة حية" description="شكل متجرك بالهوية الجديدة قبل النشر" />
          <div className="max-h-[70vh] overflow-y-auto bg-paper-2 p-3">
            <StorePreview store={form} theme={previewTheme} products={data.products} />
          </div>
        </Panel>
      </div>

      <Panel className="xl:col-span-2">
        <PanelHeader
          title="مصمم فورم الطلب"
          description="الخانات، النصوص، والشكل — مع معاينة مباشرة لشكل الفورم على هاتف الزبون"
          action={<span className="text-[11px] text-muted-foreground">يظهر في صفحة المنتج، صفحة الهبوط، والسلة</span>}
        />
        <div className="p-3 sm:p-4">
          <LandingFormSettings
            orderForm={form.product_form}
            store={form}
            onChange={(next) => set("product_form", next)}
          />
        </div>
      </Panel>
    </div>
  );
}