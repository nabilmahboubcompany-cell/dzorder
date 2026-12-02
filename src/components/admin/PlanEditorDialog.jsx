import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminUpsertPlan } from "@/lib/admin-fns";
import { TRIAL_DAYS } from "@/lib/brand";
import { PLAN_FEATURES, PLAN_LIMITS } from "@/lib/plan-features";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const isCatalogFeature = (key) => PLAN_FEATURES.some((item) => item.key === key);

const toForm = (plan, defaultSort) => {
  const limits = {};
  PLAN_LIMITS.forEach((item) => {
    const raw = plan ? (item.storage === "limits" ? plan.limits?.[item.key] : plan[item.key]) : item.key === "max_stores" ? 1 : 0;
    limits[item.key] = Number(raw) || 0;
  });
  return {
    name: plan?.name || "",
    slug: plan?.slug || "",
    description: plan?.description || "",
    price_monthly: plan?.price_monthly ?? 0,
    price_yearly: plan?.price_yearly ?? 0,
    trial_days: plan?.trial_days ?? 0,
    sort_order: plan?.sort_order ?? defaultSort,
    is_active: plan?.is_active ?? true,
    features: (plan?.features || []).filter(isCatalogFeature),
    extra: (plan?.features || []).filter((key) => !isCatalogFeature(key)).join("\n"),
    limits,
  };
};

const slugify = (value) =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");

export default function PlanEditorDialog({ open, onOpenChange, plan, defaultSort = 0, onSaved }) {
  const savePlan = useServerFn(adminUpsertPlan);
  const [form, setForm] = useState(() => toForm(plan, defaultSort));
  const [saving, setSaving] = useState(false);
  const [slugError, setSlugError] = useState("");

  useEffect(() => {
    if (open) {
      setForm(toForm(plan, defaultSort));
      setSlugError("");
    }
  }, [open, plan, defaultSort]);

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));
  const setLimit = (key, value) => setForm((prev) => ({ ...prev, limits: { ...prev.limits, [key]: value } }));

  const toggleFeature = (key) =>
    setForm((prev) => ({
      ...prev,
      features: prev.features.includes(key)
        ? prev.features.filter((item) => item !== key)
        : [...prev.features, key],
    }));

  const save = async () => {
    if (!form.name.trim()) return toast.error("اسم الباقة مطلوب");
    if (!form.slug.trim()) {
      setSlugError("المعرّف مطلوب ويُستخدم في رابط الباقة.");
      return;
    }
    setSlugError("");
    setSaving(true);
    const extra = String(form.extra || "")
      .split(/[،,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
    const limits = {};
    PLAN_LIMITS.filter((item) => item.storage === "limits").forEach((item) => {
      limits[item.key] = Number(form.limits[item.key]) || 0;
    });
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      price_monthly: Number(form.price_monthly) || 0,
      price_yearly: Number(form.price_yearly) || 0,
      trial_days: Math.min(Number(form.trial_days) || 0, TRIAL_DAYS),
      sort_order: Number(form.sort_order) || 0,
      is_active: form.is_active,
      features: [...form.features, ...extra],
      limits,
      max_products: Number(form.limits.max_products) || 0,
      max_orders_per_month: Number(form.limits.max_orders_per_month) || 0,
    };
    try {
      await savePlan({ data: { ...payload, id: plan?.id || null } });
      toast.success("تم حفظ الباقة");
      onOpenChange(false);
      onSaved?.();
    } catch (error) {
      toast.error(error?.message || "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">{plan ? "تعديل الباقة" : "باقة جديدة"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <section className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>الاسم</Label>
              <Input
                value={form.name}
                onChange={(event) =>
                  set({ name: event.target.value, slug: plan ? form.slug : slugify(event.target.value) })
                }
                placeholder="الباقة الاحترافية"
              />
            </div>
            <div className="space-y-1.5">
              <Label>المعرّف (slug)</Label>
              <Input
                dir="ltr"
                value={form.slug}
                onChange={(event) => {
                  set({ slug: event.target.value });
                  setSlugError("");
                }}
                placeholder="pro"
              />
              {slugError ? <p className="text-[11px] text-destructive">{slugError}</p> : null}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>وصف الباقة</Label>
              <Input value={form.description} maxLength={240} onChange={(event) => set({ description: event.target.value })} placeholder="للفرق التي تريد تنظيم التأكيد والمتابعة..." />
            </div>
            <div className="space-y-1.5">
              <Label>السعر الشهري (دج)</Label>
              <Input
                type="number"
                value={form.price_monthly}
                onChange={(event) => set({ price_monthly: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>السعر السنوي (دج) — يوفر شهرين</Label>
              <Input type="number" min={0} value={form.price_yearly} onChange={(event) => set({ price_yearly: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>أيام التجربة (حد أقصى {TRIAL_DAYS})</Label>
              <Input
                type="number"
                max={TRIAL_DAYS}
                value={form.trial_days}
                onChange={(event) => set({ trial_days: event.target.value })}
              />
            </div>
          </section>

          <section>
            <p className="mb-2 text-[13px] font-semibold text-foreground">الأرقام والحدود</p>
            <p className="mb-3 text-[11px] text-muted-foreground">0 = بلا حد. هذه الأرقام تظهر للبائع في صفحة الاشتراك.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {PLAN_LIMITS.map((item) => (
                <div key={item.key} className="space-y-1.5">
                  <Label className="text-[12px]">
                    {item.label} <span className="text-muted-foreground">({item.unit})</span>
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.limits[item.key]}
                    onChange={(event) => setLimit(item.key, event.target.value)}
                  />
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[13px] font-semibold text-foreground">الميزات المشمولة</p>
              <span className="text-[11px] text-muted-foreground">{form.features.length} ميزة</span>
            </div>
            <div className="grid gap-1.5 rounded-xl border border-border p-2 sm:grid-cols-2">
              {PLAN_FEATURES.map((item) => {
                const checked = form.features.includes(item.key);
                return (
                  <label
                    key={item.key}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                      checked ? "bg-accent/60" : "hover:bg-muted/60"
                    }`}
                  >
                    <Switch checked={checked} onCheckedChange={() => toggleFeature(item.key)} className="mt-0.5" />
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-medium text-foreground">{item.label}</span>
                      <span className="block text-[11px] leading-4 text-muted-foreground">{item.hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          <section className="space-y-1.5">
            <Label>ميزات إضافية (نص حر)</Label>
            <Textarea
              rows={2}
              value={form.extra}
              onChange={(event) => set({ extra: event.target.value })}
              placeholder="دعم أولوية، تدريب شخصي…"
            />
            <p className="text-[11px] text-muted-foreground">افصل بينها بفاصلة أو سطر جديد.</p>
          </section>

          <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2.5">
            <div>
              <p className="text-[13px] font-medium text-foreground">متاحة للبيع</p>
              <p className="text-[11px] text-muted-foreground">عند الإيقاف لا تظهر للبائعين الجدد.</p>
            </div>
            <Switch checked={form.is_active} onCheckedChange={(value) => set({ is_active: value })} />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            إلغاء
          </Button>
          <Button onClick={save} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            حفظ الباقة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}