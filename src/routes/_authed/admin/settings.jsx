import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Megaphone, Save, Undo2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { adminUpsertSetting } from "@/lib/admin-fns";
import { getPaymentSettings } from "@/lib/payments-fns";
import { AdminPageHeader, Chip, Panel } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authed/admin/settings")({
  component: AdminSettingsPage,
});

const SECTIONS = [
  { id: "identity", label: "الهوية" },
  { id: "contact", label: "التواصل" },
  { id: "trial", label: "الفترة التجريبية" },
  { id: "payments", label: "الدفع والتفعيل" },
  { id: "announcement", label: "إعلان للبائعين" },
];

function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const saveSetting = useServerFn(adminUpsertSetting);
  const [form, setForm] = useState(null);
  const [initial, setInitial] = useState(null);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState("identity");
  const sectionRefs = useRef({});

  const { data: paymentSettings } = useQuery({
    queryKey: ["payment-settings"],
    queryFn: () => getPaymentSettings(),
  });

  const { data: setting, isLoading } = useQuery({
    queryKey: ["admin-setting"],
    queryFn: async () => {
      const list = await base44.entities.PlatformSetting.list({ limit: 1 });
      return (list.items ?? [])[0] ?? null;
    },
  });

  useEffect(() => {
    if (!isLoading && !form) {
      const value = {
        brand_name: setting?.brand_name || "DzOrder",
        support_email: setting?.support_email || "",
        support_phone: setting?.support_phone || "",
        trial_days: setting?.trial_days ?? 7,
        free_plan_enabled: setting?.free_plan_enabled ?? false,
        whatsapp_number: setting?.whatsapp_number || "",
        manual_payment_account: setting?.manual_payment_account || "",
        whatsapp_webhook_url: setting?.whatsapp_webhook_url || "",
        online_payments_enabled: setting?.online_payments_enabled !== false,
        announcement: setting?.announcement || "",
      };
      setForm(value);
      setInitial(value);
    }
  }, [isLoading, setting, form]);

  const dirty = form && initial && JSON.stringify(form) !== JSON.stringify(initial);

  const save = async () => {
    if (!form.brand_name.trim()) {
      toast.error("اسم العلامة مطلوب");
      return;
    }
    setSaving(true);
    try {
      await saveSetting({
        data: {
          id: setting?.id || null,
          brand_name: form.brand_name.trim(),
          support_email: form.support_email,
          support_phone: form.support_phone,
          trial_days: 7,
          free_plan_enabled: form.free_plan_enabled,
          whatsapp_number: form.whatsapp_number,
          manual_payment_account: form.manual_payment_account,
          whatsapp_webhook_url: form.whatsapp_webhook_url,
          online_payments_enabled: form.online_payments_enabled,
          announcement: form.announcement,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["admin-setting"] });
      setInitial(form);
      toast.success("تم حفظ إعدادات المنصة");
    } catch (error) {
      toast.error(error?.message || "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const scrollTo = (id) => {
    setActiveSection(id);
    sectionRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (isLoading || !form) {
    return (
      <div className="space-y-3">
        <div className="h-8 w-52 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
        <div className="h-32 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        title="إعدادات المنصة"
        description="هوية المنصة، بيانات الدعم، ومدة التجربة المجانية."
        badge={dirty ? <Chip tone="amber">تغييرات غير محفوظة</Chip> : null}
      />

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <nav className="hidden h-fit lg:sticky lg:top-20 lg:block">
          <div className="space-y-0.5 border-e border-border pe-3">
            {SECTIONS.map((section) => (
              <button
                key={section.id}
                type="button"
                onClick={() => scrollTo(section.id)}
                className={`block w-full rounded-md px-3 py-2 text-start text-[12.5px] transition-colors ${
                  activeSection === section.id
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}
              >
                {section.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="max-w-3xl space-y-4">
          <Panel className="p-5" >
            <div
              ref={(node) => {
                sectionRefs.current.identity = node;
              }}
              className="scroll-mt-20"
            >
              <h2 className="font-display text-[15px] font-semibold text-foreground">الهوية</h2>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">الاسم الذي يظهر في المنصة والإشعارات.</p>
              <div className="mt-3 space-y-1.5">
                <Label>اسم العلامة التجارية</Label>
                <Input value={form.brand_name} onChange={(event) => setForm({ ...form, brand_name: event.target.value })} />
              </div>
            </div>
          </Panel>

          <Panel className="p-5">
            <div
              ref={(node) => {
                sectionRefs.current.contact = node;
              }}
              className="scroll-mt-20"
            >
              <h2 className="font-display text-[15px] font-semibold text-foreground">التواصل</h2>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">بيانات تظهر للبائعين في صفحات الدعم.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>بريد الدعم</Label>
                  <Input dir="ltr" value={form.support_email} onChange={(event) => setForm({ ...form, support_email: event.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>هاتف الدعم</Label>
                  <Input dir="ltr" value={form.support_phone} onChange={(event) => setForm({ ...form, support_phone: event.target.value })} />
                </div>
              </div>
            </div>
          </Panel>

          <Panel className="p-5">
            <div
              ref={(node) => {
                sectionRefs.current.trial = node;
              }}
              className="scroll-mt-20"
            >
              <h2 className="font-display text-[15px] font-semibold text-foreground">الفترة التجريبية</h2>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">تُطبَّق على المتاجر الجديدة عند التسجيل.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>مدة التجربة المجانية (أيام، ثابتة 7)</Label>
                  <Input
                    type="number"
                    min={7}
                    max={7}
                    disabled
                    value={7}
                    onChange={(event) => setForm({ ...form, trial_days: event.target.value })}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2.5">
                  <div>
                    <p className="text-[12.5px] font-medium text-foreground">باقة مجانية دائمة</p>
                    <p className="text-[11px] text-muted-foreground">تظهر للبائعين كخيار دائم.</p>
                  </div>
                  <Switch checked={form.free_plan_enabled} onCheckedChange={(value) => setForm({ ...form, free_plan_enabled: value })} />
                </div>
              </div>
            </div>
          </Panel>

          <Panel className="p-5">
            <div
              ref={(node) => {
                sectionRefs.current.announcement = node;
              }}
              className="scroll-mt-20"
            >
              <h2 className="font-display text-[15px] font-semibold text-foreground">إعلان للبائعين</h2>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">رسالة قصيرة تظهر أعلى لوحة البائع.</p>
              <div className="mt-3 space-y-1.5">
                <Textarea
                  rows={3}
                  maxLength={300}
                  value={form.announcement}
                  onChange={(event) => setForm({ ...form, announcement: event.target.value })}
                  placeholder="مثال: صيانة مجدولة يوم الجمعة من 22:00 إلى 23:00."
                />
                <p className="text-end text-[11px] text-muted-foreground">{form.announcement.length}/300</p>
              </div>

              {form.announcement.trim() ? (
                <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
                  <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <p className="text-[12.5px] leading-6 text-amber-900">{form.announcement}</p>
                </div>
              ) : null}
            </div>
          </Panel>

          <Panel className="p-5">
            <div
              ref={(node) => {
                sectionRefs.current.payments = node;
              }}
              className="scroll-mt-20"
            >
              <h2 className="font-display text-[15px] font-semibold text-foreground">الدفع والتفعيل</h2>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                كيف يفعّل البائعون حساباتهم: بالبطاقة إلكترونياً أو بالتواصل معك على واتساب.
              </p>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>رقم واتساب التفعيل</Label>
                  <Input
                    dir="ltr"
                    value={form.whatsapp_number}
                    onChange={(event) => setForm({ ...form, whatsapp_number: event.target.value })}
                    placeholder="0555 00 00 00"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    يظهر للبائعين كزر «تواصل على واتساب» في صفحة الاشتراك لطلب التفعيل اليدوي.
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2.5">
                  <div>
                    <p className="text-[12.5px] font-medium text-foreground">الدفع الإلكتروني للاشتراكات</p>
                    <p className="text-[11px] text-muted-foreground">بطاقة CIB / الذهبية عبر SlickPay.</p>
                  </div>
                  <Switch
                    checked={form.online_payments_enabled}
                    onCheckedChange={(value) => setForm({ ...form, online_payments_enabled: value })}
                  />
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>معطيات الحساب للدفع اليدوي</Label>
                  <Textarea
                    rows={4}
                    value={form.manual_payment_account}
                    onChange={(event) => setForm({ ...form, manual_payment_account: event.target.value })}
                    placeholder={"CCP: 0021 4455 66 — صاحب الحساب: DzOrder\nBaridiMob: 007 99999 0000 12"}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    تظهر للبائع في نافذة الدفع اليدوي وتُدرج داخل رسالة واتساب الجاهزة.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label>رابط إشعار واتساب (اختياري)</Label>
                  <Input
                    dir="ltr"
                    value={form.whatsapp_webhook_url}
                    onChange={(event) => setForm({ ...form, whatsapp_webhook_url: event.target.value })}
                    placeholder="https://api.example.com/whatsapp/send"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    يُرسل إليه {`{ to, message }`} عند تفعيل اشتراك، لإشعار البائع على واتساب.
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {paymentSettings?.configured ? (
                  <Chip tone="emerald">مفاتيح SlickPay مهيّأة</Chip>
                ) : (
                  <Chip tone="danger">مفاتيح SlickPay غير مهيّأة</Chip>
                )}
                <span className="text-[12px] text-muted-foreground">
                  {paymentSettings?.configured
                    ? `البيئة: ${paymentSettings.mode === "test" ? "تجريبية" : "إنتاج"}`
                    : "أضف مفاتيح SlickPay من صفحة Secrets لتفعيل الدفع بالبطاقة."}
                </span>
              </div>
            </div>
          </Panel>

          <div className={`sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 shadow-sm transition-all ${dirty ? "border-primary/30 bg-card" : "border-border bg-card/70"}`}>
            <p className="text-[12px] text-muted-foreground">
              {dirty ? "لديك تغييرات غير محفوظة." : "كل التغييرات محفوظة."}
            </p>
            <div className="flex items-center gap-2">
              {dirty ? (
                <Button variant="outline" className="gap-1.5" onClick={() => setForm(initial)} disabled={saving}>
                  <Undo2 className="h-4 w-4" /> تجاهل
                </Button>
              ) : null}
              <Button className="gap-2" onClick={save} disabled={saving || !dirty}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                حفظ الإعدادات
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}