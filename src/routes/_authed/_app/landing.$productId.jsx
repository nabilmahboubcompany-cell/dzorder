import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Copy, ExternalLink, Layers, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { deleteLanding, getLandingEditor, saveLanding } from "@/lib/landing-fns";
import { resolveOrderForm } from "@/lib/landing-form";
import { seedBlocks } from "@/lib/landing-blocks";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import LandingBlockBuilder from "@/components/landing/LandingBlockBuilder";
import LandingBumpSettings from "@/components/landing/LandingBumpSettings";
import LandingFormSettings from "@/components/landing/LandingFormSettings";
import LandingUpsellSettings from "@/components/landing/LandingUpsellSettings";
import LandingSettingsPanel from "@/components/landing/LandingSettingsPanel";

export const Route = createFileRoute("/_authed/_app/landing/$productId")({
  validateSearch: (search) => ({
    landing: typeof search.landing === "string" && search.landing ? search.landing : undefined,
  }),
  component: LandingEditorPage,
});

function LandingEditorPage() {
  const { productId } = useParams({ from: "/_authed/_app/landing/$productId" });
  const { landing: landingId } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fetchEditor = useServerFn(getLandingEditor);
  const save = useServerFn(saveLanding);
  const remove = useServerFn(deleteLanding);

  const { data, isLoading } = useQuery({
    queryKey: ["landing-editor", productId, landingId || "default"],
    queryFn: () => fetchEditor({ data: { product_id: productId, landing_id: landingId || null } }),
  });

  const [form, setForm] = useState(null);

  useEffect(() => {
    if (!data || form) return;
    const landing = data.landing;
    setForm({
      // صفحة قديمة بلا بلوكات: نبنيها من محتواها الحالي بدل البدء من فراغ.
      blocks: landing?.blocks?.length ? landing.blocks : seedBlocks({ landing, product: data.product }),
      headline: landing?.headline || data.product.name,
      subheadline: landing?.subheadline || data.product.short_description || "",
      description: landing?.description || data.product.description || "",
      images: landing?.images?.length ? landing.images : data.product.images?.slice(0, 8) || [],
      benefits: landing?.benefits || [],
      faq: landing?.faq || [],
      cta_text: landing?.cta_text || "اطلب الآن",
      guarantee_text: landing?.guarantee_text || "",
      delivery_text: landing?.delivery_text || "",
      order_form: landing?.order_form || resolveOrderForm(null),
      form_id: landing?.form_id || "",
      order_bump: landing?.order_bump || { enabled: false, product_id: "", title: "", price: 0 },
      order_upsell:
        landing?.order_upsell || { enabled: false, product_id: "", title: "", note: "", cta_text: "", price: 0 },
      design: landing?.design || "classic",
      seo_title: landing?.seo_title || "",
      seo_description: landing?.seo_description || "",
      is_published: landing?.is_published ?? true,
    });
  }, [data, form]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: { product_id: productId, landing_id: data?.landing?.id || null, ...payload } }),
    onSuccess: () => {
      toast.success("تم حفظ صفحة الهبوط");
      queryClient.invalidateQueries({ queryKey: ["landing-editor", productId] });
      queryClient.invalidateQueries({ queryKey: ["landing-pages"] });
      queryClient.invalidateQueries({ queryKey: ["product-landings", productId] });
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const removeMutation = useMutation({
    mutationFn: () => remove({ data: { product_id: productId } }),
    onSuccess: () => {
      toast.success("تم حذف صفحة الهبوط");
      queryClient.invalidateQueries({ queryKey: ["landing-pages"] });
      navigate({ to: "/landing" });
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  if (isLoading || !data || !form) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  const slug = `${data.storeSlug}-${data.product.slug}`;
  const url = typeof window !== "undefined" ? `${window.location.origin}/offer/${slug}` : "";
  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const headingBlock = form.blocks.find((block) => block.type === "heading");
  const imageCount = form.blocks
    .filter((block) => block.type === "images")
    .reduce((total, block) => total + (block.values?.images?.length || 0), 0);

  return (
    <div>
      <PageHeader
        title={`محرّر صفحة الهبوط — ${data.product.name}`}
        description="ابنِ الصفحة كما تريد: صور، عناوين، مزايا وأسئلة، ونموذج الطلب في النهاية."
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="gap-2 border-navy-200">
              <a href={`/offer/${slug}`} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4" /> معاينة
              </a>
            </Button>
            <Button
              variant="outline"
              className="gap-2 border-navy-200"
              onClick={() => {
                navigator.clipboard.writeText(url);
                toast.success("تم نسخ الرابط");
              }}
            >
              <Copy className="h-4 w-4" /> نسخ الرابط
            </Button>
          </div>
        }
      />

      <Link
        to="/landing"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-navy-500 hover:text-brand-700"
      >
        <ArrowRight className="h-3.5 w-3.5" /> كل صفحات الهبوط
      </Link>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_0.9fr]">
        <div>
          <LandingBlockBuilder blocks={form.blocks} onChange={(blocks) => update("blocks", blocks)} />

          <Card className="mt-4 border-navy-100 p-4">
            <p className="text-sm font-semibold text-navy-900">نموذج الطلب</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-navy-500">
              يظهر بعد آخر بلوك في الصفحة. عدّل عنوانه وحقوله من هنا.
            </p>
            <div className="mt-3">
              <LandingFormSettings
                orderForm={form.order_form}
                onChange={(next) => update("order_form", next)}
                formId={form.form_id}
                onFormId={(next) => update("form_id", next)}
                store={data.store}
              />
            </div>
          </Card>

          <Card className="mt-4 border-navy-100 p-4">
            <LandingBumpSettings
              bump={form.order_bump}
              products={data.products || []}
              onChange={(next) => update("order_bump", next)}
            />
          </Card>

          <Card className="mt-4 border-navy-100 p-4">
            <LandingUpsellSettings
              upsell={form.order_upsell}
              products={data.products || []}
              onChange={(next) => update("order_upsell", next)}
            />
          </Card>

          <Button
            className="mt-4 w-full gap-2 bg-brand-600 py-3 hover:bg-brand-700"
            onClick={() => mutation.mutate(form)}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            حفظ ونشر التعديلات
          </Button>
        </div>

        <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <LandingSettingsPanel
            form={form}
            update={update}
            onDelete={() => removeMutation.mutate()}
            deleting={removeMutation.isPending}
          />

          <Card className="border-navy-100 p-4">
            <p className="text-xs font-semibold text-navy-700">رابط الصفحة</p>
            <p className="mt-1 break-all text-[11px] text-brand-700" dir="ltr">
              /offer/{slug}
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-navy-400">
              استعمل هذا الرابط في إعلانات فيسبوك أو إنستغرام أو واتساب — الطلبات تجيك مباشرة في لوحة التحكم.
            </p>
          </Card>

          <Card className="border-navy-100 p-4">
            <p className="text-xs font-semibold text-navy-700">ملخّص الصفحة</p>
            <div className="mt-2 rounded-xl border border-navy-100 p-3">
              <p className="text-sm font-bold text-navy-900">{headingBlock?.values?.title || data.product.name}</p>
              {headingBlock?.values?.subtitle ? (
                <p className="mt-1 text-xs text-navy-500">{headingBlock.values.subtitle}</p>
              ) : null}
              <p className="num mt-2 text-sm font-bold text-brand-700">{data.product.price} دج</p>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-navy-500">
              <Layers className="h-3.5 w-3.5" /> {form.blocks.length} بلوك — {imageCount} صورة
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}