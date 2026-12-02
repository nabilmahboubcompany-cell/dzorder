import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { getThankYou, saveThankYou } from "@/lib/thankyou-fns";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import ThankYouPreview from "@/components/templates/ThankYouPreview";

export const Route = createFileRoute("/_authed/_app/thank-you")({
  component: ThankYouPage,
});

function ThankYouPage() {
  const fetchThankYou = useServerFn(getThankYou);
  const { data, isLoading } = useQuery({ queryKey: ["thank-you-settings"], queryFn: () => fetchThankYou() });

  if (isLoading || !data) {
    return <div className="grid place-items-center py-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  return (
    <div>
      <PageHeader
        title="صفحة الشكر"
        description="ما يراه الزبون بعد إرسال الطلب — عدّل النصوص والصورة واختبر المعاينة قبل النشر."
      />
      <Editor initial={data.config} store={data.store} />
    </div>
  );
}

function Editor({ initial, store }) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveThankYou);
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async () => {
    if (String(form.title || "").trim().length < 2) {
      toast.error("العنوان مطلوب");
      return;
    }
    setBusy(true);
    try {
      await save({
        data: {
          is_enabled: form.is_enabled !== false,
          badge_text: form.badge_text || "",
          title: form.title,
          message: form.message || "",
          image_url: form.image_url || "",
          next_step_text: form.next_step_text || "",
          cta_label: form.cta_label || "",
          cta_url: form.cta_url || "",
          show_order_number: form.show_order_number !== false,
          show_summary: form.show_summary !== false,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["thank-you-settings"] });
      toast.success("تم حفظ صفحة الشكر");
    } catch (error) {
      toast.error(error?.message || "تعذر الحفظ");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[12.5px] font-semibold text-foreground">تفعيل صفحة الشكر المخصصة</p>
            <p className="text-[11px] text-muted-foreground">عند التعطيل تُعرض صفحة الشكر الافتراضية.</p>
          </div>
          <Switch checked={form.is_enabled !== false} onCheckedChange={(value) => set("is_enabled", value)} />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11.5px]">شارة أعلى الصفحة</Label>
          <Input value={form.badge_text || ""} maxLength={40} onChange={(event) => set("badge_text", event.target.value)} placeholder="تم تسجيل الطلب" />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11.5px]">العنوان</Label>
          <Input value={form.title || ""} maxLength={90} onChange={(event) => set("title", event.target.value)} placeholder="شكراً لك، طلبك وصلنا" />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11.5px]">الرسالة</Label>
          <Textarea rows={3} value={form.message || ""} maxLength={400} onChange={(event) => set("message", event.target.value)} />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11.5px]">الخطوة التالية</Label>
          <Textarea rows={2} value={form.next_step_text || ""} maxLength={400} onChange={(event) => set("next_step_text", event.target.value)} placeholder="سنتصل بك لتأكيد الطلب قبل الإرسال." />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11.5px]">رابط صورة (اختياري)</Label>
          <Input value={form.image_url || ""} onChange={(event) => set("image_url", event.target.value)} placeholder="https://…" dir="ltr" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-[11.5px]">نص الزر</Label>
            <Input value={form.cta_label || ""} maxLength={40} onChange={(event) => set("cta_label", event.target.value)} placeholder="متابعة التسوق" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11.5px]">رابط الزر</Label>
            <Input value={form.cta_url || ""} maxLength={300} onChange={(event) => set("cta_url", event.target.value)} placeholder="/shop/…" dir="ltr" />
          </div>
        </div>

        <div className="space-y-2 border-t border-border pt-3">
          <label className="flex items-center justify-between gap-3 text-[12px] text-foreground">
            إظهار رقم الطلب
            <Switch checked={form.show_order_number !== false} onCheckedChange={(value) => set("show_order_number", value)} />
          </label>
          <label className="flex items-center justify-between gap-3 text-[12px] text-foreground">
            إظهار ملخص الطلب
            <Switch checked={form.show_summary !== false} onCheckedChange={(value) => set("show_summary", value)} />
          </label>
        </div>

        <Button type="button" className="h-9 w-full gap-1.5 text-[12px]" disabled={busy} onClick={submit}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          حفظ التغييرات
        </Button>
      </div>

      <div className="space-y-2">
        <p className="text-[12px] font-semibold text-foreground">معاينة حيّة</p>
        <ThankYouPreview
          storeName={store.name}
          config={{ ...form, accent: store.primary_color || "" }}
          template={store.template}
        />
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          هذه هي الترويسة التي تظهر أعلى صفحة الشكر في متجرك بعد تأكيد الطلب.
        </p>
      </div>
    </div>
  );
}