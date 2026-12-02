import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, Loader2, Rocket } from "lucide-react";
import { saveLandingPublishing } from "@/lib/landing-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";

const STATUSES = [
  { value: "draft", label: "مسودة" },
  { value: "published", label: "منشورة" },
  { value: "scheduled", label: "مجدولة" },
];

const toLocalInput = (iso) => (iso ? String(iso).slice(0, 16) : "");

export default function LandingPublishPanel({ landing, funnels = [], campaigns = [], onSaved }) {
  const queryClient = useQueryClient();
  const savePublishing = useServerFn(saveLandingPublishing);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (!landing) return;
    setForm({
      slug: landing.slug || "",
      publish_status: landing.publish_status || (landing.is_published === false ? "draft" : "published"),
      publish_at: toLocalInput(landing.publish_at),
      funnel_id: landing.funnel_id || "",
      campaign_id: landing.campaign_id || "",
      seo_title: landing.seo_title || "",
      seo_description: landing.seo_description || "",
      share_image: landing.share_image || "",
    });
  }, [landing?.id, landing?.slug, landing?.publish_status, landing?.publish_at]);

  if (!landing || !form) return null;

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    setBusy(true);
    try {
      const result = await savePublishing({
        data: {
          landing_id: landing.id,
          slug: form.slug.trim() || undefined,
          publish_status: form.publish_status,
          publish_at: form.publish_at ? new Date(form.publish_at).toISOString() : "",
          funnel_id: form.funnel_id,
          campaign_id: form.campaign_id,
          seo_title: form.seo_title,
          seo_description: form.seo_description,
          share_image: form.share_image,
        },
      });
      update("slug", result.slug);
      await queryClient.invalidateQueries({ queryKey: ["page-studio"] });
      onSaved?.();
      toast.success(result.publish_status === "scheduled" ? "تم جدولة النشر" : "تم حفظ إعدادات النشر");
    } catch (error) {
      toast.error(error?.message || "تعذر حفظ إعدادات النشر");
    } finally {
      setBusy(false);
    }
  };

  const publicPath = `/offer/${form.slug || landing.slug}`;

  return (
    <Panel>
      <PanelHeader title="النشر وSEO" description="الرابط، الحالة، الجدولة، وربط الصفحة بخط مسار أو حملة" />
      <div className="space-y-3 p-3 sm:p-4">
        <div>
          <Label className="text-[11.5px] text-muted-foreground">رابط الصفحة</Label>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="shrink-0 text-[11px] text-muted-foreground" dir="ltr">/offer/</span>
            <Input dir="ltr" value={form.slug} onChange={(event) => update("slug", event.target.value)} className="h-9 text-[12px]" />
            <button
              type="button"
              aria-label="نسخ الرابط"
              onClick={() => {
                navigator.clipboard.writeText(publicPath);
                toast.success("تم نسخ الرابط");
              }}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-border text-muted-foreground hover:text-foreground"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div>
          <Label className="text-[11.5px] text-muted-foreground">حالة النشر</Label>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {STATUSES.map((status) => (
              <button
                key={status.value}
                type="button"
                onClick={() => update("publish_status", status.value)}
                className={cn(
                  "rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
                  form.publish_status === status.value
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {status.label}
              </button>
            ))}
          </div>
        </div>

        {form.publish_status === "scheduled" ? (
          <div>
            <Label className="text-[11.5px] text-muted-foreground">وقت النشر</Label>
            <Input
              type="datetime-local"
              value={form.publish_at}
              onChange={(event) => update("publish_at", event.target.value)}
              className="num mt-1 h-9 text-[12px]"
            />
          </div>
        ) : null}

        {funnels.length ? (
          <div>
            <Label className="text-[11.5px] text-muted-foreground">ربط بخط مسار</Label>
            <select
              value={form.funnel_id}
              onChange={(event) => update("funnel_id", event.target.value)}
              className="mt-1 h-9 w-full rounded-md border border-input bg-card px-2 text-[12px] text-foreground"
            >
              <option value="">بدون ربط</option>
              {funnels.map((funnel) => (
                <option key={funnel.id} value={funnel.id}>
                  {funnel.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {campaigns.length ? (
          <div>
            <Label className="text-[11.5px] text-muted-foreground">ربط بحملة تسويق</Label>
            <select
              value={form.campaign_id}
              onChange={(event) => update("campaign_id", event.target.value)}
              className="mt-1 h-9 w-full rounded-md border border-input bg-card px-2 text-[12px] text-foreground"
            >
              <option value="">بدون ربط</option>
              {campaigns.map((campaign) => (
                <option key={campaign.id} value={campaign.id}>
                  {campaign.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div className="border-t border-border pt-3">
          <p className="mb-2 text-[11.5px] font-semibold text-foreground">SEO للصفحة</p>
          <div className="space-y-2">
            <Input
              placeholder="عنوان الصفحة في جوجل (60 حرفاً)"
              value={form.seo_title}
              maxLength={70}
              onChange={(event) => update("seo_title", event.target.value)}
              className="h-9 text-[12px]"
            />
            <Textarea
              placeholder="وصف الصفحة في نتائج البحث (160 حرفاً)"
              value={form.seo_description}
              maxLength={180}
              rows={2}
              onChange={(event) => update("seo_description", event.target.value)}
              className="text-[12px]"
            />
            <Input
              dir="ltr"
              placeholder="رابط صورة المشاركة https://..."
              value={form.share_image}
              onChange={(event) => update("share_image", event.target.value)}
              className="h-9 text-[12px]"
            />
          </div>
        </div>

        <Button className="h-9 w-full gap-1.5 text-[12px]" onClick={save} disabled={busy}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />} حفظ إعدادات النشر
        </Button>
      </div>
    </Panel>
  );
}