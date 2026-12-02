import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckCircle2, Circle, Copy, ExternalLink, Facebook, ImagePlus, Loader2, MessageCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getSellerProductCatalog, saveStoreSettings } from "@/lib/seller-fns";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Image } from "@/components/ui/image";

export const Route = createFileRoute("/_authed/_app/store")({
  component: StoreSettingsPage,
});

function StoreSettingsPage() {
  const { data: workspace, isLoading } = useWorkspace();
  const store = workspace?.store;
  const hasWebhookFeature = workspace?.plan?.features?.includes("webhooks") === true;
  const queryClient = useQueryClient();
  const saveSettings = useServerFn(saveStoreSettings);
  const fetchProductCatalog = useServerFn(getSellerProductCatalog);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);

  const { data: wilayas = [] } = useQuery({
    queryKey: ["wilayas"],
    queryFn: async () => (await base44.entities.Wilaya.list({ sort: "code", limit: 100 })).items ?? [],
    staleTime: Infinity,
  });

  const { data: productCatalog } = useQuery({
    queryKey: ["product-catalog", store?.id],
    enabled: !!store?.id,
    queryFn: () => fetchProductCatalog({ data: {} }),
  });
  const products = productCatalog?.products ?? [];
  const productCount = productCatalog?.product_count ?? 0;

  useEffect(() => {
    if (store && !form) {
      setForm({
        name: store.name || "",
        slug: store.slug || "",
        description: store.description || "",
        logo_url: store.logo_url || "",
        banner_url: store.banner_url || "",
        phone: store.phone || "",
        secondary_phone: store.secondary_phone || "",
        address: store.address || "",
        wilaya_code: store.wilaya_code || "",
        whatsapp: store.whatsapp || "",
        facebook: store.facebook || "",
        instagram: store.instagram || "",
        payment_methods: ["cod"],
        low_stock_threshold: store.low_stock_threshold ?? 5,
        default_delivery_fee: store.default_delivery_fee ?? 500,
        free_delivery_threshold: store.free_delivery_threshold ?? 0,
        gift_product_id: store.gift_product_id || "",
        gift_threshold: store.gift_threshold ?? 0,
        default_language: store.default_language || "ar",
        meta_pixel_id: store.meta_pixel_id || "",
        tiktok_pixel_id: store.tiktok_pixel_id || "",
        meta_capi_token: "",
        meta_capi_configured: !!store.meta_capi_configured,
        meta_conversion_event: store.meta_conversion_event || "purchase",
        shipping_policy: store.shipping_policy || "",
        returns_policy: store.returns_policy || "",
        order_webhook_url: store.order_webhook_url || "",
        order_webhook_secret: "",
        order_webhook_secret_configured: !!store.order_webhook_secret_configured,
        is_published: store.is_published ?? true,
        checkout_mode: store.checkout_mode === "direct" ? "direct" : "cart",
        quick_checkout_enabled: store.quick_checkout_enabled !== false,
        quantity_selector_enabled: store.quantity_selector_enabled !== false,
      });
    }
  }, [store, form]);

  if (isLoading || !form) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const upload = async (key, file) => {
    const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
    update(key, file_url);
  };

  const save = async () => {
    setSaving(true);
    try {
      const slug = String(form.slug || form.name).toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
      await saveSettings({ data: {
        name: form.name,
        slug,
        description: form.description,
        logo_url: form.logo_url,
        banner_url: form.banner_url,
        phone: form.phone,
        secondary_phone: form.secondary_phone,
        address: form.address,
        wilaya_code: form.wilaya_code,
        whatsapp: form.whatsapp,
        facebook: form.facebook,
        instagram: form.instagram,
        low_stock_threshold: Number(form.low_stock_threshold) || 0,
        default_delivery_fee: Number(form.default_delivery_fee) || 0,
        free_delivery_threshold: Number(form.free_delivery_threshold) || 0,
        gift_product_id: form.gift_product_id,
        gift_threshold: Number(form.gift_threshold) || 0,
        default_language: form.default_language,
        meta_pixel_id: form.meta_pixel_id,
        tiktok_pixel_id: form.tiktok_pixel_id,
        meta_capi_token: form.meta_capi_token,
        meta_conversion_event: form.meta_conversion_event,
        shipping_policy: form.shipping_policy,
        returns_policy: form.returns_policy,
        order_webhook_url: form.order_webhook_url,
        order_webhook_secret: form.order_webhook_secret,
        is_published: form.is_published,
        checkout_mode: form.checkout_mode,
        quick_checkout_enabled: form.quick_checkout_enabled,
        quantity_selector_enabled: form.quantity_selector_enabled,
      }});
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      toast.success("تم حفظ إعدادات المتجر");
    } catch (error) {
      toast.error("تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const storeUrl = typeof window !== "undefined" ? `${window.location.origin}/shop/${form.slug}` : "";

  const readiness = [
    { label: "اسم ووصف المتجر", done: !!form.name && !!form.description },
    { label: "شعار المتجر", done: !!form.logo_url },
    { label: "رقم هاتف للتواصل", done: !!form.phone },
    { label: "رابط متجر واضح", done: !!form.slug },
    { label: "سعر توصيل محدد", done: Number(form.default_delivery_fee) > 0 },
    { label: "الدفع عند الاستلام مفعّل", done: true },
    { label: "منتج واحد على الأقل", done: productCount > 0 },
    { label: "المتجر ظاهر للزبائن", done: !!form.is_published },
  ];
  const doneCount = readiness.filter((item) => item.done).length;
  const readinessPercent = Math.round((doneCount / readiness.length) * 100);

  return (
    <div>
      <PageHeader title="متجري" description="كل ما يظهر لزبائنك في المتجر الإلكتروني" />

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-navy-100 bg-white p-3">
        <span className="text-xs text-navy-400">رابط المتجر:</span>
        <a href={`/shop/${form.slug}`} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-700 hover:underline" dir="ltr">
          /shop/{form.slug}
        </a>
        <Button
          size="sm"
          variant="ghost"
          className="gap-1.5 text-xs"
          onClick={() => {
            navigator.clipboard.writeText(storeUrl);
            toast.success("تم نسخ الرابط");
          }}
        >
          <Copy className="h-3.5 w-3.5" /> نسخ
        </Button>
        <div className="mr-auto flex flex-wrap items-center gap-1.5">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`تسوّق من ${form.name}${form.description ? ` — ${form.description}` : ""}`)}%20${encodeURIComponent(storeUrl)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-xs font-medium text-brand-700 hover:bg-brand-100"
          >
            <MessageCircle className="h-3.5 w-3.5" /> واتساب
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(storeUrl)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-100"
          >
            <Facebook className="h-3.5 w-3.5" /> فيسبوك
          </a>
          <a href={`/shop/${form.slug}`} target="_blank" rel="noreferrer">
            <Button size="sm" variant="outline" className="gap-1.5 border-navy-200 text-xs">
              <ExternalLink className="h-3.5 w-3.5" /> معاينة
            </Button>
          </a>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">هوية المتجر</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label>اسم المتجر</Label>
                <Input value={form.name} onChange={(e) => update("name", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>رابط المتجر (Slug)</Label>
                <Input dir="ltr" value={form.slug} onChange={(e) => update("slug", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>الوصف</Label>
                <Textarea rows={3} value={form.description} onChange={(e) => update("description", e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "logo_url", label: "الشعار" },
                  { key: "banner_url", label: "صورة الغلاف" },
                ].map((item) => (
                  <div key={item.key} className="space-y-1.5">
                    <Label>{item.label}</Label>
                    <div className="flex items-center gap-2">
                      <div className="h-16 w-16 overflow-hidden rounded-lg border border-navy-100 bg-navy-50">
                        {form[item.key] ? (
                          <Image src={form[item.key]} alt={item.label} className="h-full w-full object-cover" />
                        ) : null}
                      </div>
                      <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-navy-200 px-3 py-2 text-xs text-navy-500 hover:border-brand-400">
                        <ImagePlus className="h-3.5 w-3.5" /> رفع
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => e.target.files?.[0] && upload(item.key, e.target.files[0])}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">معلومات التواصل</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>الهاتف</Label>
                <Input dir="ltr" value={form.phone} onChange={(e) => update("phone", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>هاتف ثانٍ</Label>
                <Input dir="ltr" value={form.secondary_phone} onChange={(e) => update("secondary_phone", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>واتساب</Label>
                <Input dir="ltr" value={form.whatsapp} onChange={(e) => update("whatsapp", e.target.value)} placeholder="213555000000" />
              </div>
              <div className="space-y-1.5">
                <Label>الولاية</Label>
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
              <div className="space-y-1.5 sm:col-span-2">
                <Label>العنوان</Label>
                <Input value={form.address} onChange={(e) => update("address", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>فيسبوك</Label>
                <Input dir="ltr" value={form.facebook} onChange={(e) => update("facebook", e.target.value)} placeholder="https://facebook.com/..." />
              </div>
              <div className="space-y-1.5">
                <Label>إنستغرام</Label>
                <Input dir="ltr" value={form.instagram} onChange={(e) => update("instagram", e.target.value)} placeholder="https://instagram.com/..." />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">إعدادات البيع</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label>سعر التوصيل الافتراضي (دج)</Label>
                <Input
                  type="number"
                  value={form.default_delivery_fee}
                  onChange={(e) => update("default_delivery_fee", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>حد التنبيه لنقص المخزون</Label>
                <Input
                  type="number"
                  value={form.low_stock_threshold}
                  onChange={(e) => update("low_stock_threshold", e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-2 block">طريقة الدفع</Label>
                <div className="flex items-start gap-2.5 rounded-lg border border-brand-200 bg-brand-50/60 px-3 py-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  <div>
                    <p className="text-sm font-medium text-navy-800">الدفع عند الاستلام</p>
                    <p className="text-[11px] leading-5 text-navy-500">
                      كل المتاجر تعمل بالدفع عند الاستلام. الدفع الإلكتروني (CIB / الذهبية) مخصص لاشتراكات المنصة فقط.
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-navy-50 px-3 py-2.5">
                <div>
                  <p className="text-sm text-navy-700">المتجر ظاهر للزبائن</p>
                  <p className="text-[11px] text-navy-400">أوقفه لإخفاء المتجر مؤقتاً</p>
                </div>
                <Switch checked={form.is_published} onCheckedChange={(v) => update("is_published", v)} />
              </div>
            </CardContent>
          </Card>

          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">تجربة الشراء</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <div className="flex items-center justify-between gap-3 rounded-lg bg-navy-50 px-3 py-2.5">
                <div>
                  <p className="text-sm text-navy-700">السلة الإلكترونية</p>
                  <p className="text-[11px] leading-5 text-navy-400">
                    الزبون يجمع عدة منتجات ثم يطلب مرة واحدة. أوقفها للبيع المباشر من صفحة المنتج.
                  </p>
                </div>
                <Switch
                  checked={form.checkout_mode !== "direct"}
                  onCheckedChange={(v) => update("checkout_mode", v ? "cart" : "direct")}
                />
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-navy-50 px-3 py-2.5">
                <div>
                  <p className="text-sm text-navy-700">نموذج الطلب في صفحة المنتج</p>
                  <p className="text-[11px] leading-5 text-navy-400">
                    يطلب الزبون من نفس الصفحة بدون خطوة إضافية. أوقفه ليطلب من صفحة السلة فقط.
                  </p>
                </div>
                <Switch
                  checked={form.quick_checkout_enabled}
                  onCheckedChange={(v) => update("quick_checkout_enabled", v)}
                />
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-navy-50 px-3 py-2.5">
                <div>
                  <p className="text-sm text-navy-700">محدّد الكمية</p>
                  <p className="text-[11px] leading-5 text-navy-400">
                    أزرار زيادة ونقصان الكمية في صفحة المنتج. أوقفه إذا كنت تبيع قطعة واحدة فقط.
                  </p>
                </div>
                <Switch
                  checked={form.quantity_selector_enabled}
                  onCheckedChange={(v) => update("quantity_selector_enabled", v)}
                />
              </div>
              {form.checkout_mode === "direct" && !form.quick_checkout_enabled ? (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800">
                  لا يمكن إيقاف الاثنين معاً: سيبقى نموذج الطلب مفعّلاً حتى يستطيع الزبون الشراء.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">العروض والهدايا</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label>توصيل مجاني فوق (دج)</Label>
                <Input
                  type="number"
                  min="0"
                  value={form.free_delivery_threshold}
                  onChange={(e) => update("free_delivery_threshold", e.target.value)}
                  placeholder="0 = معطّل"
                />
                <p className="text-[11px] text-navy-400">يُحسب على مجموع المنتجات قبل الخصم.</p>
              </div>
              <div className="space-y-1.5">
                <Label>هدية مجانية فوق (دج)</Label>
                <Input
                  type="number"
                  min="0"
                  value={form.gift_threshold}
                  onChange={(e) => update("gift_threshold", e.target.value)}
                  placeholder="0 = معطّل"
                />
              </div>
              <div className="space-y-1.5">
                <Label>المنتج الهدية</Label>
                <Select
                  value={form.gift_product_id || "none"}
                  onValueChange={(value) => update("gift_product_id", value === "none" ? "" : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر منتجاً" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value="none">بدون هدية</SelectItem>
                    {products.map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">التتبع والتحليلات</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label>Meta Pixel ID</Label>
                <Input
                  dir="ltr"
                  value={form.meta_pixel_id}
                  onChange={(e) => update("meta_pixel_id", e.target.value)}
                  placeholder="123456789012345"
                />
              </div>
              <div className="space-y-1.5">
                <Label>TikTok Pixel ID</Label>
                <Input
                  dir="ltr"
                  value={form.tiktok_pixel_id}
                  onChange={(e) => update("tiktok_pixel_id", e.target.value)}
                  placeholder="CXXXXXXXXXXXXXX"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Meta Conversions API Token</Label>
                <Input
                  dir="ltr"
                  value={form.meta_capi_token}
                  onChange={(e) => update("meta_capi_token", e.target.value)}
                  placeholder={form.meta_capi_configured ? "مفتاح محفوظ — أدخل مفتاحاً جديداً للاستبدال" : "EAAxxxxxxx…"}
                />
              </div>
              <div className="space-y-1.5">
                <Label>حدث التحويل المُرسل من السيرفر</Label>
                <Select
                  value={form.meta_conversion_event || "purchase"}
                  onValueChange={(v) => update("meta_conversion_event", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="purchase">Purchase — شراء</SelectItem>
                    <SelectItem value="lead">Lead — طلب محتمل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-[11px] leading-relaxed text-navy-400">
                تُحمّل البكسلات فقط بعد موافقة الزائر على كوكيز الإعلانات، وتتوقف عند الرفض. الحدث من السيرفر
                (CAPI) يُرسل عند إنشاء الطلب ولا يتأثر بحاجب الإعلانات.
              </p>
            </CardContent>
          </Card>

          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">لغة المتجر</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Select
                value={form.default_language || "ar"}
                onValueChange={(v) => update("default_language", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ar">العربية</SelectItem>
                  <SelectItem value="fr">Français</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[11px] leading-relaxed text-navy-400">
                تُطبَّق على واجهة متجرك: القوائم، السلة، نموذج الطلب، واتجاه الصفحة. أسماء المنتجات والولايات
                تبقى كما كتبتها.
              </p>
            </CardContent>
          </Card>

          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">سياسات المتجر</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label>سياسة الشحن والتوصيل</Label>
                <Textarea
                  rows={4}
                  value={form.shipping_policy}
                  onChange={(e) => update("shipping_policy", e.target.value)}
                  placeholder="مثال: التوصيل إلى المنزل 58 ولاية خلال 24 إلى 72 ساعة، الدفع عند الاستلام."
                />
              </div>
              <div className="space-y-1.5">
                <Label>سياسة الاسترجاع والتبديل</Label>
                <Textarea
                  rows={4}
                  value={form.returns_policy}
                  onChange={(e) => update("returns_policy", e.target.value)}
                  placeholder="مثال: يمكن استرجاع المنتج خلال 7 أيام إذا كان مغلقاً وغير مستعمل."
                />
              </div>
              <p className="text-[11px] leading-relaxed text-navy-400">
                تظهر الصفحتان في فوتر متجرك تلقائياً عند كتابة أي منهما.
              </p>
            </CardContent>
          </Card>

          {hasWebhookFeature ? <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">ويب هوك الطلبات</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label>رابط الاستقبال (HTTPS)</Label>
                <Input
                  dir="ltr"
                  value={form.order_webhook_url}
                  onChange={(e) => update("order_webhook_url", e.target.value)}
                  placeholder="https://example.com/hooks/dzorder"
                />
              </div>
              <div className="space-y-1.5">
                <Label>المفتاح السري (اختياري)</Label>
                <Input
                  dir="ltr"
                  value={form.order_webhook_secret}
                  onChange={(e) => update("order_webhook_secret", e.target.value)}
                  placeholder={form.order_webhook_secret_configured ? "مفتاح محفوظ — أدخل مفتاحاً جديداً للاستبدال" : "signing secret"}
                />
              </div>
              <p className="text-[11px] leading-relaxed text-navy-400">
                يُرسل حدث <span dir="ltr">order.created</span> بصيغة JSON عند كل طلب جديد عبر HTTPS فقط، مع ترويسة{" "}
                <span dir="ltr">X-Dzorder-Signature</span> (HMAC-SHA256). تُسجّل محاولات التسليم في صفحة التكاملات؛ ويمكن إعادة المحاولة يدوياً أو معالجة الأحداث المستحقة من هناك.
              </p>
            </CardContent>
          </Card> : <Card className="border-navy-100 p-4"><p className="text-sm font-semibold text-navy-800">Webhooks غير مشمولة في خطتك</p><p className="mt-1 text-xs text-navy-500">ترقَّ إلى الباقة الاحترافية أو الأعمال لربط أنظمتك الخارجية.</p></Card>}

          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">جاهزية المتجر</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              <div className="flex items-center justify-between text-xs text-navy-500">
                <span>
                  {doneCount} من {readiness.length} مكتمل
                </span>
                <span className="num font-semibold text-navy-800">{readinessPercent}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-navy-100">
                <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${readinessPercent}%` }} />
              </div>
              <ul className="space-y-1.5 pt-1">
                {readiness.map((item) => (
                  <li key={item.label} className="flex items-center gap-2 text-xs">
                    {item.done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-navy-300" />
                    )}
                    <span className={item.done ? "text-navy-700" : "text-navy-500"}>{item.label}</span>
                  </li>
                ))}
              </ul>
              {productCount === 0 ? (
                <Link
                  to="/products/new"
                  className="inline-flex w-full items-center justify-center rounded-lg bg-navy-50 px-3 py-2 text-xs font-semibold text-navy-700 hover:bg-navy-100"
                >
                  أضف أول منتج لمتجرك
                </Link>
              ) : null}
            </CardContent>
          </Card>

          <Button className="w-full bg-brand-600 hover:bg-brand-700" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ إعدادات المتجر
          </Button>
        </div>
      </div>
    </div>
  );
}