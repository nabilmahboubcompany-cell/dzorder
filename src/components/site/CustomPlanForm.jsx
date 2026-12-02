import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitCustomPlanRequest } from "@/lib/plan-requests-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initial = {
  name: "",
  store_name: "",
  email: "",
  phone: "",
  orders_per_month: "",
  team_size: "",
  needs: "",
};

export default function CustomPlanForm() {
  const [form, setForm] = useState(initial);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const submit = useServerFn(submitCustomPlanRequest);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.email && !form.phone) {
      setError("اترك بريداً إلكترونياً أو رقم هاتف حتى نتواصل معك.");
      return;
    }
    setSubmitting(true);
    try {
      await submit({
        data: {
          name: form.name,
          store_name: form.store_name,
          email: form.email,
          phone: form.phone,
          orders_per_month: Number(form.orders_per_month) || 0,
          team_size: Number(form.team_size) || 0,
          needs: form.needs,
        },
      });
      setDone(true);
      setForm(initial);
    } catch (submitError) {
      setError(submitError?.message || "تعذر إرسال الطلب، حاول مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-primary" strokeWidth={1.6} />
        <h2 className="mt-3 font-display text-[18px] font-semibold text-foreground">وصلنا طلبك</h2>
        <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
          سنراجع حجم طلباتك وفريقك ونرسل لك عرضاً مكتوباً على بريدك أو هاتفك خلال يوم عمل.
        </p>
        <Button variant="outline" className="mt-4" onClick={() => setDone(false)}>
          إرسال طلب آخر
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-lg border border-border bg-card p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="cp-name">الاسم</Label>
          <Input id="cp-name" value={form.name} onChange={set("name")} required minLength={2} maxLength={80} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="cp-store">المتجر</Label>
          <Input id="cp-store" value={form.store_name} onChange={set("store_name")} required minLength={2} maxLength={80} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="cp-orders">عدد الطلبيات شهرياً</Label>
          <Input
            id="cp-orders"
            type="number"
            min={0}
            max={1000000}
            inputMode="numeric"
            value={form.orders_per_month}
            onChange={set("orders_per_month")}
            placeholder="مثال: 4000"
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="cp-team">حجم الفريق</Label>
          <Input
            id="cp-team"
            type="number"
            min={0}
            max={10000}
            inputMode="numeric"
            value={form.team_size}
            onChange={set("team_size")}
            placeholder="مثال: 8"
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="cp-email">البريد الإلكتروني</Label>
          <Input id="cp-email" type="email" dir="ltr" value={form.email} onChange={set("email")} maxLength={120} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="cp-phone">رقم الهاتف</Label>
          <Input id="cp-phone" type="tel" dir="ltr" value={form.phone} onChange={set("phone")} maxLength={30} className="mt-1.5" />
        </div>
      </div>

      <div className="mt-4">
        <Label htmlFor="cp-needs">الاحتياج</Label>
        <Textarea
          id="cp-needs"
          value={form.needs}
          onChange={set("needs")}
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          placeholder="عدد المتاجر، عدد السواق، تكاملات مطلوبة، اتفاقية الخدمة، أو أي شرط خاص."
          className="mt-1.5"
        />
      </div>

      {error ? <p className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{error}</p> : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          نستخدم بياناتك للرد على طلبك فقط، ولا نشاركها مع أي طرف آخر.
        </p>
        <Button type="submit" disabled={submitting} className="gap-2">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {submitting ? "جارٍ الإرسال" : "أرسل الطلب"}
        </Button>
      </div>
    </form>
  );
}