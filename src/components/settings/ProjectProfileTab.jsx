import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ImagePlus, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { saveProjectProfile } from "@/lib/store-settings-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { Image } from "@/components/ui/image";

export default function ProjectProfileTab({ hub, refresh }) {
  const save = useServerFn(saveProjectProfile);
  const [form, setForm] = useState({ name: "", logo_url: "" });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (hub?.store) setForm({ name: hub.store.name || "", logo_url: hub.store.logo_url || "" });
  }, [hub?.store?.id, hub?.store?.name, hub?.store?.logo_url]);

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpe?g)$/.test(file.type)) {
      toast.error("الشعار يقبل PNG أو JPG فقط");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("حجم الشعار يجب أن يكون أقل من 2 ميغابايت");
      return;
    }
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      setForm((current) => ({ ...current, logo_url: file_url }));
      toast.success("تم رفع الشعار — اضغط حفظ لتثبيته");
    } catch (error) {
      toast.error(error?.message || "تعذر رفع الشعار");
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (form.name.trim().length < 2) {
      toast.error("اسم المشروع مطلوب");
      return;
    }
    setSaving(true);
    try {
      await save({ data: { name: form.name, logo_url: form.logo_url } });
      refresh();
      toast.success("تم حفظ الملف الشخصي للمشروع");
    } catch (error) {
      toast.error(error?.message || "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
      <Panel>
        <PanelHeader title="هوية المشروع" description="الشعار والاسم كما يظهران في المتجر والفواتير" />
        <div className="space-y-4 p-4 sm:p-5">
          <div className="space-y-2">
            <Label className="text-[12px]">شعار المشروع</Label>
            <div className="flex items-center gap-4 rounded-lg border border-dashed border-line-strong bg-paper-2/50 p-4">
              <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-card">
                {form.logo_url ? (
                  <Image src={form.logo_url} alt="شعار المشروع" className="h-full w-full object-cover" />
                ) : (
                  <ImagePlus className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
                )}
              </div>
              <div className="min-w-0">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-[12px] font-medium text-foreground hover:bg-paper-2">
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                  اختيار صورة
                  <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={upload} disabled={uploading} />
                </label>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  PNG أو JPG · المقاس الموصى به 200×200 بكسل · أقل من 2 ميغابايت
                </p>
                {form.logo_url ? (
                  <button
                    type="button"
                    onClick={() => setForm((current) => ({ ...current, logo_url: "" }))}
                    className="mt-1 text-[11px] font-medium text-destructive hover:underline"
                  >
                    إزالة الشعار
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px]">اسم المشروع</Label>
            <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={80} />
            <p className="text-[11px] text-muted-foreground">يظهر في المتجر، صفحة التتبع، ورسائل التأكيد.</p>
          </div>

          <Button onClick={submit} disabled={saving || uploading} className="h-10 gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ الملف الشخصي
          </Button>
        </div>
      </Panel>

      <Panel className="h-fit">
        <PanelHeader title="معاينة فورية" description="كما يراها الزبون" />
        <div className="p-4 sm:p-5">
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-paper-2">
                {form.logo_url ? (
                  <Image src={form.logo_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="font-display text-[18px] font-bold text-muted-foreground">
                    {(form.name || "م").trim().charAt(0)}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-[15px] font-semibold text-foreground">{form.name || "اسم المشروع"}</p>
                <p className="truncate text-[11.5px] text-muted-foreground" dir="ltr">
                  {hub?.public_url || ""}
                </p>
              </div>
            </div>
            <div className="mt-4 rounded-lg bg-paper-2/60 p-3 text-[11.5px] leading-relaxed text-muted-foreground">
              الشعار والاسم يظهران في رأس المتجر، صفحة تتبع الطلب، ورسالة تأكيد واتساب.
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
}