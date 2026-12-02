import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { savePixelSettings, testPixelEvent } from "@/lib/store-settings-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

const FIELDS = [
  {
    key: "meta_pixel_id",
    platform: "meta",
    label: "Meta Pixel",
    hint: "من Meta Events Manager ← إعدادات البكسل. يُستخدم لحدث الشراء والزائرين.",
    placeholder: "1234567890123456",
  },
  {
    key: "tiktok_pixel_id",
    platform: "tiktok",
    label: "TikTok Pixel",
    hint: "من TikTok Ads Manager ← Assets ← Events. يقيس المشاهدة والسلة والشراء.",
    placeholder: "CXXXXXXXXXXXXXXXXXXX",
  },
  {
    key: "snap_pixel_id",
    platform: "snap",
    label: "Snapchat Pixel",
    hint: "من Snapchat Ads Manager ← Events Manager. لقياس زوار المتجر والشراء.",
    placeholder: "xxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  },
  {
    key: "google_ads_id",
    platform: "google_ads",
    label: "Google Ads",
    hint: "معرّف التحويل بصيغة AW-XXXXXXXXX من صفحة التحويلات في Google Ads.",
    placeholder: "AW-123456789",
  },
  {
    key: "ga4_measurement_id",
    platform: "ga4",
    label: "GA4",
    hint: "معرّف القياس G-XXXXXXXX من إدارة بيانات Google Analytics.",
    placeholder: "G-XXXXXXXXXX",
  },
  {
    key: "gtm_container_id",
    platform: "gtm",
    label: "Google Tag Manager",
    hint: "معرّف الحاوية GTM-XXXXXXX. إن استخدمته يمكنك إدارة كل الوسوم من داخله.",
    placeholder: "GTM-XXXXXXX",
  },
];

const empty = {
  meta_pixel_id: "",
  tiktok_pixel_id: "",
  snap_pixel_id: "",
  google_ads_id: "",
  ga4_measurement_id: "",
  gtm_container_id: "",
};

export default function PixelsTab({ hub, refresh }) {
  const save = useServerFn(savePixelSettings);
  const test = useServerFn(testPixelEvent);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState("");
  const [results, setResults] = useState({});

  useEffect(() => {
    if (!hub?.setting) return;
    setForm({
      meta_pixel_id: hub.setting.meta_pixel_id || "",
      tiktok_pixel_id: hub.setting.tiktok_pixel_id || "",
      snap_pixel_id: hub.setting.snap_pixel_id || "",
      google_ads_id: hub.setting.google_ads_id || "",
      ga4_measurement_id: hub.setting.ga4_measurement_id || "",
      gtm_container_id: hub.setting.gtm_container_id || "",
    });
  }, [hub?.setting?.meta_pixel_id, hub?.setting?.tiktok_pixel_id, hub?.setting?.snap_pixel_id, hub?.setting?.google_ads_id, hub?.setting?.ga4_measurement_id, hub?.setting?.gtm_container_id]);

  const submit = async () => {
    setBusy("save");
    try {
      await save({ data: form });
      refresh();
      toast.success("تم حفظ إعدادات التتبع");
    } catch (error) {
      toast.error(error?.message || "تعذر الحفظ");
    } finally {
      setBusy("");
    }
  };

  const runTest = async (field) => {
    const value = String(form[field.key] || "").trim();
    if (!value) {
      toast.error("أدخل المعرّف أولًا ثم اختبره");
      return;
    }
    setBusy(field.platform);
    try {
      const result = await test({ data: { platform: field.platform, value } });
      setResults((current) => ({ ...current, [field.key]: result }));
    } catch (error) {
      setResults((current) => ({
        ...current,
        [field.key]: { ok: false, message: error?.message || "تعذر الاختبار" },
      }));
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title="البكسلات والتتبع"
          description="حقل مستقل لكل منصة — التتبع لا يعمل قبل موافقة الزائر على الكوكيز"
          action={
            <Button size="sm" onClick={submit} disabled={busy === "save"}>
              {busy === "save" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} حفظ
            </Button>
          }
        />
        <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          {FIELDS.map((field) => {
            const result = results[field.key];
            return (
              <div key={field.key} className="space-y-1.5 rounded-lg border border-border p-3">
                <Label className="text-[12px] font-semibold">{field.label}</Label>
                <div className="flex gap-2">
                  <Input
                    dir="ltr"
                    placeholder={field.placeholder}
                    value={form[field.key]}
                    maxLength={60}
                    onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    disabled={busy === field.platform}
                    onClick={() => runTest(field)}
                  >
                    {busy === field.platform ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "اختبر الحدث"}
                  </Button>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">{field.hint}</p>
                {result ? (
                  <p
                    className={`flex items-start gap-1.5 rounded-md p-2 text-[11px] leading-relaxed ${
                      result.ok ? "chip-success" : "chip-danger"
                    }`}
                  >
                    {result.ok ? (
                      <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 h-3 w-3 shrink-0" />
                    )}
                    {result.message}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel>
        <div className="p-4 text-[11.5px] leading-relaxed text-muted-foreground sm:p-5">
          شريط موافقة الكوكيز يمنع تحميل أي بكسل قبل الموافقة، وعند الرفض تُمسح كوكيز الإعلانات وتتوقف كل الأحداث. الطلبات
          المحتجزة للاشتباه لا تُرسل إلى البكسلات ولا إلى Conversions API.
        </div>
      </Panel>
    </div>
  );
}