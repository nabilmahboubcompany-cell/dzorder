import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Store } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { createStore } from "@/lib/seller-fns";
import { useWorkspace } from "@/hooks/useWorkspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STORE_TEMPLATES } from "@/lib/store-templates";

export const Route = createFileRoute("/_authed/onboarding")({
  // وجهة ما بعد إنشاء المتجر: مسار داخلي فقط (مثلاً /checkout/lifetime من عرض مدى الحياة).
  validateSearch: (search) => ({
    next: typeof search.next === "string" && search.next.startsWith("/") && !search.next.startsWith("//")
      ? search.next
      : undefined,
  }),
  component: OnboardingPage,
});

function OnboardingPage() {
  const { data, isLoading } = useWorkspace();
  const { user } = useAuth();
  const { next } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    currency: "DZD",
    target_market: "DZ",
    template: STORE_TEMPLATES[0].value,
    acquisition_source: "other",
    acquisition_source_other: "",
    phone: "",
    wilaya_code: "",
    address: "",
    description: "",
  });

  const { data: wilayas = [] } = useQuery({
    queryKey: ["wilayas"],
    queryFn: async () => (await base44.entities.Wilaya.list({ sort: "code", limit: 100 })).items ?? [],
    staleTime: Infinity,
  });

  useEffect(() => {
    if (!isLoading && data?.store) navigate({ to: next || "/dashboard" });
  }, [isLoading, data, navigate, next]);

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name || !form.phone || !form.wilaya_code) {
      toast.error("أكمل اسم المتجر، الهاتف والولاية");
      return;
    }
    setSaving(true);
    try {
      const wilaya = wilayas.find((w) => w.code === form.wilaya_code);
      await createStore({
        data: {
          name: form.name,
          slug: form.slug || undefined,
          currency: form.currency,
          target_market: form.target_market,
          template: form.template,
          acquisition_source: form.acquisition_source,
          acquisition_source_other: form.acquisition_source_other,
          phone: form.phone,
          wilaya_code: form.wilaya_code,
          wilaya_name: wilaya?.name_ar || "",
          address: form.address,
          description: form.description,
        },
      });
      await queryClient.invalidateQueries();
      toast.success("تم إنشاء متجرك بنجاح، اختر خطة لتفعيل حسابك");
      navigate({ to: next || "/billing" });
    } catch (error) {
      toast.error(error?.message || "تعذر إنشاء المتجر");
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-navy-50">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy-950 py-10">
      <div className="container-page max-w-2xl">
        <div className="mb-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-500 text-navy-950">
            <Store className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">أنشئ متجرك</h1>
          <p className="mt-2 text-sm text-navy-300">
            خطوة واحدة تفصلك عن إدارة طلباتك ومتجرك الإلكتروني.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6 shadow-xl">
          <div className="space-y-1.5">
            <Label>اسم المتجر *</Label>
            <Input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="متجر النور" />
          </div>
          <div className="space-y-1.5">
            <Label>رابط المتجر المفضل (اختياري)</Label>
            <Input dir="ltr" value={form.slug} onChange={(e) => update("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} placeholder="noor-store" />
            <p className="text-[11px] text-slate-500">إذا خليته فارغاً، ننشئه تلقائياً من اسم المتجر.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>السوق المستهدف *</Label>
              <Select value={form.target_market} onValueChange={(v) => update("target_market", v)}>
                <SelectTrigger><SelectValue placeholder="اختر السوق" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DZ">الجزائر</SelectItem>
                  <SelectItem value="MA" disabled>المغرب — قريباً</SelectItem>
                  <SelectItem value="SA" disabled>السعودية — قريباً</SelectItem>
                  <SelectItem value="AE" disabled>الإمارات — قريباً</SelectItem>
                  <SelectItem value="GCC" disabled>دول الخليج — قريباً</SelectItem>
                  <SelectItem value="OTHER" disabled>أسواق أخرى — قريباً</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>عملة المتجر *</Label>
              <Select value={form.currency} onValueChange={(v) => update("currency", v)}>
                <SelectTrigger><SelectValue placeholder="اختر العملة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DZD">DZD — الدينار الجزائري</SelectItem>
                  <SelectItem value="MAD" disabled>MAD — قريباً</SelectItem>
                  <SelectItem value="SAR" disabled>SAR — قريباً</SelectItem>
                  <SelectItem value="AED" disabled>AED — قريباً</SelectItem>
                  <SelectItem value="USD" disabled>USD — قريباً</SelectItem>
                  <SelectItem value="EUR" disabled>EUR — قريباً</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>القالب الأولي للمتجر *</Label>
              <Select value={form.template} onValueChange={(v) => update("template", v)}>
                <SelectTrigger><SelectValue placeholder="اختر القالب" /></SelectTrigger>
                <SelectContent>
                  {STORE_TEMPLATES.map((template) => (
                    <SelectItem key={template.value} value={template.value}>
                      {template.label} — {template.origin.split("·")[1]?.trim()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>وين سمعت على DzOrder؟</Label>
              <Select value={form.acquisition_source} onValueChange={(v) => update("acquisition_source", v)}>
                <SelectTrigger><SelectValue placeholder="اختر المصدر" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="facebook">Facebook</SelectItem>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="google">Google</SelectItem>
                  <SelectItem value="tiktok">TikTok</SelectItem>
                  <SelectItem value="youtube">YouTube</SelectItem>
                  <SelectItem value="friend">صديق أو توصية</SelectItem>
                  <SelectItem value="event">معرض أو فعالية</SelectItem>
                  <SelectItem value="other">مصدر آخر</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {form.acquisition_source === "other" ? (
            <div className="space-y-1.5">
              <Label>حدد المصدر (اختياري)</Label>
              <Input value={form.acquisition_source_other} onChange={(e) => update("acquisition_source_other", e.target.value)} placeholder="مثلاً: إعلان أو موقع آخر" />
            </div>
          ) : null}
          <p className="text-[11px] leading-5 text-slate-500">الإطلاق الأول يدعم البيع داخل الجزائر والدينار الجزائري. الأسواق والعملات الأخرى ستُفعّل بعد اكتمال الشحن والتسعير والتقارير الخاصة بها.</p>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
            <p className="font-semibold text-slate-800">صاحب المتجر</p>
            <p>{user?.full_name || "الاسم المرتبط بحسابك"} · {user?.email || ""}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>رقم الهاتف *</Label>
              <Input
                dir="ltr"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="0555 00 00 00"
              />
            </div>
            <div className="space-y-1.5">
              <Label>الولاية *</Label>
              <Select value={form.wilaya_code} onValueChange={(v) => update("wilaya_code", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الولاية" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {wilayas.map((w) => (
                    <SelectItem key={w.code} value={w.code}>
                      {w.code} — {w.name_ar}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>العنوان</Label>
            <Input value={form.address} onChange={(e) => update("address", e.target.value)} placeholder="البلدية، الشارع" />
          </div>
          <div className="space-y-1.5">
            <Label>وصف قصير للمتجر</Label>
            <Textarea
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              rows={3}
              placeholder="ماذا تبيع؟ وكيف يمكن للزبون التواصل معك؟"
            />
          </div>

          <Button type="submit" disabled={saving} className="w-full bg-brand-600 hover:bg-brand-700">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            إنشاء المتجر والمتابعة
          </Button>
          <p className="text-center text-xs text-navy-400">
            ستحصل على تجربة مجانية لمدة 7 أيام، ورابط متجر خاص بك.
          </p>
        </form>
      </div>
    </div>
  );
}