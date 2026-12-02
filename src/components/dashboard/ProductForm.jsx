import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { slugify } from "@/lib/constants";
import { normalizeTiers } from "@/lib/pricing";
import { manageProductCategory, saveSellerProduct } from "@/lib/seller-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ImageUploader from "@/components/media/ImageUploader";

export function ProductForm({ store, categories = [], product = null, variants = [], canReadFinance = false, canWriteFinance = false }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const saveProduct = useServerFn(saveSellerProduct);
  const manageCategory = useServerFn(manageProductCategory);
  const [saving, setSaving] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [form, setForm] = useState({
    name: product?.name || "",
    slug: product?.slug || "",
    short_description: product?.short_description || "",
    description: product?.description || "",
    price: product?.price ?? "",
    compare_at_price: product?.compare_at_price ?? "",
    cost_price: canReadFinance ? product?.cost_price ?? "" : "",
    sku: product?.sku || "",
    category_id: product?.category_id || "",
    track_inventory: product?.track_inventory !== false,
    stock_quantity: product?.stock_quantity ?? 0,
    is_active: product?.is_active ?? true,
    has_variants: product?.has_variants ?? false,
    images: product?.images || [],
  });
  const [rows, setRows] = useState(
    variants.map((v) => ({ id: v.id, size: v.size || "", color: v.color || "", stock_quantity: v.stock_quantity ?? 0, price_override: v.price_override ?? "" })),
  );

  const [tiers, setTiers] = useState(normalizeTiers(product?.quantity_prices));

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const addCategory = async () => {
    if (!newCategory.trim()) return;
    const created = await manageCategory({
      data: { action: "create", name: newCategory.trim(), sort_order: categories.length },
    });
    update("category_id", created.id);
    setNewCategory("");
    queryClient.invalidateQueries({ queryKey: ["categories"] });
    queryClient.invalidateQueries({ queryKey: ["product-catalog"] });
    toast.success("تمت إضافة الفئة");
  };

  const addRow = () =>
    setRows((prev) => [...prev, { size: "", color: "", stock_quantity: 0, price_override: "" }]);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name || form.price === "") {
      toast.error("اسم المنتج والسعر مطلوبان");
      return;
    }
    setSaving(true);
    try {
      const slug = slugify(form.slug || form.name) || `product-${Date.now()}`;
      const category = categories.find((c) => c.id === form.category_id);
      const totalStock = form.has_variants
        ? rows.reduce((sum, row) => sum + (Number(row.stock_quantity) || 0), 0)
        : Number(form.stock_quantity) || 0;

      const payload = {
        store_id: store.id,
        name: form.name,
        slug,
        short_description: form.short_description,
        description: form.description,
        images: form.images,
        price: Number(form.price) || 0,
        compare_at_price: Number(form.compare_at_price) || 0,
        quantity_prices: normalizeTiers(tiers),
        ...(canWriteFinance ? { cost_price: Number(form.cost_price) || 0 } : {}),
        sku: form.sku,
        category_id: form.category_id || "",
        category_name: category?.name || "",
        track_inventory: form.track_inventory,
        stock_quantity: form.track_inventory ? totalStock : 0,
        is_active: form.is_active,
        has_variants: form.has_variants,
        sizes: [...new Set(rows.map((r) => r.size).filter(Boolean))],
        colors: [...new Set(rows.map((r) => r.color).filter(Boolean))],
      };

      await saveProduct({
        data: {
          ...payload,
          id: product?.id || null,
          variants: form.has_variants
            ? rows.map((row) => ({
                id: row.id || null,
                size: row.size,
                color: row.color,
                stock_quantity: Number(row.stock_quantity) || 0,
                price_override: row.price_override === "" ? null : Number(row.price_override),
              }))
            : [],
        },
      });

      queryClient.invalidateQueries();
      toast.success(product ? "تم تحديث المنتج" : "تمت إضافة المنتج");
      navigate({ to: "/products" });
    } catch (error) {
      toast.error(error?.message || "تعذر حفظ المنتج");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        <Card className="border-navy-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">معلومات المنتج</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label>اسم المنتج *</Label>
              <Input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="فستان صيفي" />
            </div>
            <div className="space-y-1.5">
              <Label>الرابط (Slug)</Label>
              <Input
                dir="ltr"
                value={form.slug}
                onChange={(e) => update("slug", e.target.value)}
                placeholder="summer-dress"
              />
              <p className="text-[11px] text-navy-400">يُستخدم في رابط صفحة المنتج داخل متجرك.</p>
            </div>
            <div className="space-y-1.5">
              <Label>وصف قصير</Label>
              <Input value={form.short_description} onChange={(e) => update("short_description", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>الوصف الكامل</Label>
              <Textarea rows={5} value={form.description} onChange={(e) => update("description", e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-navy-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">الصور (حتى 5)</CardTitle>
          </CardHeader>
          <CardContent>
            <ImageUploader
              value={form.images}
              onChange={(next) => update("images", next)}
              max={5}
              hint="الصورة الأولى هي الغلاف في المتجر — حتى 5 صور، بجودة عالية."
            />
          </CardContent>
        </Card>

        <Card className="border-navy-100">
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">المقاسات والألوان</CardTitle>
            <div className="flex items-center gap-2">
              <Label htmlFor="has-variants" className="text-xs text-navy-500">منتج بخيارات</Label>
              <Switch id="has-variants" checked={form.has_variants} onCheckedChange={(v) => update("has_variants", v)} />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {!form.has_variants ? (
              <p className="text-sm text-navy-500">
                {form.track_inventory
                  ? "المنتج يُباع بدون مقاسات أو ألوان، وتُدار كميته من حقل المخزون."
                  : "المنتج يُباع بدون مقاسات أو ألوان، وبلا حد للكمية لأن تتبّع المخزون متوقف."}
              </p>
            ) : (
              <>
                {rows.length === 0 ? (
                  <p className="text-sm text-navy-400">أضف خياراً واحداً على الأقل (مقاس أو لون).</p>
                ) : (
                  <div className="space-y-2">
                    {rows.map((row, index) => (
                      <div key={row.id || index} className="grid grid-cols-[1fr_1fr_0.7fr_0.8fr_auto] gap-2">
                        <Input
                          placeholder="المقاس"
                          value={row.size}
                          onChange={(e) => setRows((prev) => prev.map((r, i) => (i === index ? { ...r, size: e.target.value } : r)))}
                        />
                        <Input
                          placeholder="اللون"
                          value={row.color}
                          onChange={(e) => setRows((prev) => prev.map((r, i) => (i === index ? { ...r, color: e.target.value } : r)))}
                        />
                        <Input
                          type="number"
                          placeholder="الكمية"
                          value={row.stock_quantity}
                          onChange={(e) => setRows((prev) => prev.map((r, i) => (i === index ? { ...r, stock_quantity: e.target.value } : r)))}
                        />
                        <Input
                          type="number"
                          placeholder="سعر خاص"
                          value={row.price_override}
                          onChange={(e) => setRows((prev) => prev.map((r, i) => (i === index ? { ...r, price_override: e.target.value } : r)))}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                          className="text-red-500"
                          aria-label="حذف الخيار"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                <Button type="button" variant="outline" size="sm" onClick={addRow} className="gap-1.5 border-navy-200">
                  <Plus className="h-3.5 w-3.5" /> إضافة خيار
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="border-navy-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">السعر والمخزون</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label>سعر البيع (دج) *</Label>
              <Input type="number" min={0} value={form.price} onChange={(e) => update("price", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>السعر قبل التخفيض (دج)</Label>
              <Input
                type="number"
                min={0}
                value={form.compare_at_price}
                onChange={(e) => update("compare_at_price", e.target.value)}
                placeholder="اتركه فارغاً إن لم يكن هناك تخفيض"
              />
              <p className="text-[11px] text-navy-400">يظهر مشطوباً مع شارة نسبة الخصم على المنتج.</p>
            </div>
            {canReadFinance ? (
              <div className="space-y-1.5">
                <Label>سعر الشراء (دج)</Label>
                <Input type="number" min={0} value={form.cost_price} disabled={!canWriteFinance} onChange={(e) => update("cost_price", e.target.value)} />
                <p className="text-[11px] text-navy-400">{canWriteFinance ? "يُستخدم لحساب الربح." : "يمكنك الاطلاع فقط؛ تعديل التكلفة يحتاج صلاحية مالية."}</p>
              </div>
            ) : null}
            <div className="rounded-lg border border-border bg-paper-2/60 p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-foreground">تتبّع المخزون لهذا المنتج</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                    {form.track_inventory
                      ? "يُخصم الرصيد عند التأكيد ويُمنع البيع عند النفاد."
                      : "يُباع بلا حد ولا يظهر «نفد المخزون» ولا تنبيهات نقص."}
                  </p>
                </div>
                <Switch
                  checked={form.track_inventory}
                  onCheckedChange={(v) => update("track_inventory", v)}
                  aria-label="تتبّع المخزون"
                />
              </div>
            </div>
            {form.track_inventory && !form.has_variants ? (
              <div className="space-y-1.5">
                <Label>الكمية في المخزون</Label>
                <Input type="number" min={0} value={form.stock_quantity} onChange={(e) => update("stock_quantity", e.target.value)} />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label>رمز المنتج (SKU)</Label>
              <Input dir="ltr" value={form.sku} onChange={(e) => update("sku", e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-navy-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">الباندلز والعروض</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {tiers.length === 0 ? (
              <p className="text-sm text-navy-500">أضف باندل ليظهر كبطاقة عرض في صفحة المنتج.</p>
            ) : (
              <div className="space-y-2">
                {tiers.map((tier, index) => (
                  <div key={index} className="space-y-2 rounded-lg border border-navy-100 bg-navy-50/40 p-2.5">
                    <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
                      <Input
                        type="number"
                        min={2}
                        placeholder="من كمية"
                        value={tier.min_quantity}
                        onChange={(e) =>
                          setTiers((prev) =>
                            prev.map((t, i) => (i === index ? { ...t, min_quantity: e.target.value } : t)),
                          )
                        }
                      />
                      <Input
                        type="number"
                        min={0}
                        placeholder="سعر القطعة"
                        value={tier.price}
                        onChange={(e) =>
                          setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, price: e.target.value } : t)))
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setTiers((prev) => prev.filter((_, i) => i !== index))}
                        className="text-red-500"
                        aria-label="حذف السعر"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input
                        placeholder="اسم الباندل (اختياري)"
                        value={tier.label || ""}
                        maxLength={40}
                        onChange={(e) =>
                          setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, label: e.target.value } : t)))
                        }
                      />
                      <Select
                        value={tier.badge || "none"}
                        onValueChange={(value) =>
                          setTiers((prev) =>
                            prev.map((t, i) => (i === index ? { ...t, badge: value === "none" ? "" : value } : t)),
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="شارة العرض" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">بدون شارة</SelectItem>
                          <SelectItem value="الأكثر طلباً">الأكثر طلباً</SelectItem>
                          <SelectItem value="أفضل قيمة">أفضل قيمة</SelectItem>
                          <SelectItem value="توفير">توفير</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setTiers((prev) => [...prev, { min_quantity: 3, price: "", label: "", badge: "" }])}
              className="gap-1.5 border-navy-200"
            >
              <Plus className="h-3.5 w-3.5" /> إضافة باندل
            </Button>
            <p className="text-[11px] leading-relaxed text-navy-400">
              مثال: من 3 قطع بـ 1500 دج للقطعة. يظهر كبطاقة «3 قطع» في صفحة المنتج، ويُطبَّق السعر نفسه في السلة وفي
              حساب الطلب.
            </p>
          </CardContent>
        </Card>

        <Card className="border-navy-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">الفئة والحالة</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Select value={form.category_id} onValueChange={(v) => update("category_id", v)}>
              <SelectTrigger>
                <SelectValue placeholder="بدون فئة" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="فئة جديدة"
              />
              <Button type="button" variant="outline" onClick={addCategory} className="border-navy-200">
                إضافة
              </Button>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-navy-50 px-3 py-2.5">
              <span className="text-sm text-navy-700">منتج نشط في المتجر</span>
              <Switch checked={form.is_active} onCheckedChange={(v) => update("is_active", v)} />
            </div>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full bg-brand-600 hover:bg-brand-700" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {product ? "حفظ التغييرات" : "إضافة المنتج"}
        </Button>
      </div>
    </form>
  );
}