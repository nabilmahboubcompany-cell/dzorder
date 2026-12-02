import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { createManualOrder, getManualOrderOptions } from "@/lib/seller-fns";
import { barcodeLookup } from "@/lib/pos-fns";
import BarcodeInput from "@/components/pos/BarcodeInput";
import { PAYMENT_METHODS, formatMoney } from "@/lib/constants";
import { PHONE_ERROR_AR, isValidDzPhone } from "@/lib/phone";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/_app/orders/new")({
  component: NewOrderPage,
});

function NewOrderPage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fetchOptions = useServerFn(getManualOrderOptions);

  const [customer, setCustomer] = useState({
    full_name: "",
    phone: "",
    secondary_phone: "",
    wilaya_code: "",
    municipality: "",
    address: "",
  });
  const [lines, setLines] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [barcode, setBarcode] = useState("");
  const [selectedVariant, setSelectedVariant] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [deliveryFee, setDeliveryFee] = useState(store?.default_delivery_fee ?? 500);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [deliveryCompanyId, setDeliveryCompanyId] = useState("");
  const [notes, setNotes] = useState("");

  const { data: options } = useQuery({
    queryKey: ["manual-order-options", store?.id],
    queryFn: () => fetchOptions({ data: {} }),
    enabled: !!store?.id,
  });
  const wilayas = options?.wilayas ?? [];
  const products = options?.products ?? [];
  const companies = options?.companies ?? [];

  const product = products.find((p) => p.id === selectedProduct);
  const variants = product?.variants ?? [];
  const variant = variants.find((v) => v.id === selectedVariant);
  const unitPrice = variant?.price_override ?? product?.price ?? 0;
  const subtotal = useMemo(() => lines.reduce((sum, line) => sum + line.unit_price * line.quantity, 0), [lines]);
  const total = subtotal + Number(deliveryFee || 0);

  const addLine = () => {
    if (!product) return;
    if (product.has_variants && !selectedVariant) {
      toast.error("اختر المقاس أو اللون");
      return;
    }
    setLines((prev) => [
      ...prev,
      {
        key: `${product.id}-${selectedVariant}-${Date.now()}`,
        product_id: product.id,
        variant_id: selectedVariant || "",
        name: product.name,
        variant_label: [variant?.size, variant?.color].filter(Boolean).join(" / "),
        quantity: Number(quantity) || 1,
        unit_price: Number(unitPrice) || 0,
      },
    ]);
    setSelectedProduct("");
    setSelectedVariant("");
    setQuantity(1);
  };

  const lookupBarcode = useServerFn(barcodeLookup);

  const scanBarcode = async (value) => {
    try {
      const found = await lookupBarcode({ data: { code: value } });
      if (!found?.found) {
        toast.error(found?.message || "لم يُعثر على المنتج");
        return;
      }
      setSelectedProduct(found.product.id);
      setSelectedVariant(found.variant?.id || "");
      setQuantity(1);
      toast.success(`تم اختيار ${found.product.name}`);
    } catch (error) {
      toast.error(error?.message || "لم يُعثر على المنتج");
    }
  };

  const mutation = useMutation({
    mutationFn: (payload) => createManualOrder({ data: payload }),
    onSuccess: (result) => {
      queryClient.invalidateQueries();
      toast.success(`تم إنشاء الطلب ${result.order_number}`);
      navigate({ to: "/orders/$orderId", params: { orderId: result.id } });
    },
    onError: (error) => toast.error(error?.message || "تعذر إنشاء الطلب"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!customer.full_name || !customer.phone || !customer.wilaya_code) {
      toast.error("أكمل اسم الزبون، الهاتف والولاية");
      return;
    }
    if (!isValidDzPhone(customer.phone)) {
      toast.error(PHONE_ERROR_AR);
      return;
    }
    if (lines.length === 0) {
      toast.error("أضف منتجاً واحداً على الأقل");
      return;
    }
    mutation.mutate({
      customer,
      items: lines.map((line) => ({
        product_id: line.product_id,
        variant_id: line.variant_id || null,
        quantity: line.quantity,
      })),
      delivery_fee: Number(deliveryFee) || 0,
      payment_method: paymentMethod,
      delivery_company_id: deliveryCompanyId || null,
      notes,
    });
  };

  return (
    <form onSubmit={submit}>
      <PageHeader title="طلب جديد" description="سجّل طلباً ورد من فيسبوك أو إنستغرام أو الهاتف" />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">معلومات الزبون</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>الاسم الكامل *</Label>
                <Input value={customer.full_name} onChange={(e) => setCustomer({ ...customer, full_name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>الهاتف *</Label>
                <Input dir="ltr" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>هاتف ثانٍ</Label>
                <Input dir="ltr" value={customer.secondary_phone} onChange={(e) => setCustomer({ ...customer, secondary_phone: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>الولاية *</Label>
                <Select value={customer.wilaya_code} onValueChange={(v) => setCustomer({ ...customer, wilaya_code: v })}>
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
              <div className="space-y-1.5">
                <Label>البلدية</Label>
                <Input value={customer.municipality} onChange={(e) => setCustomer({ ...customer, municipality: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>العنوان</Label>
                <Input value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} />
              </div>
            </CardContent>
          </Card>

          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">المنتجات</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <BarcodeInput
                value={barcode}
                onChange={setBarcode}
                onSubmit={(value) => {
                  setBarcode("");
                  scanBarcode(value);
                }}
                placeholder="امسح الباركود لاختيار المنتج"
              />
              <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr_0.6fr_auto]">
                <Select value={selectedProduct} onValueChange={(v) => { setSelectedProduct(v); setSelectedVariant(""); }}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر منتجاً" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} — {formatMoney(p.price)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {product?.has_variants ? (
                  <Select value={selectedVariant} onValueChange={setSelectedVariant}>
                    <SelectTrigger>
                      <SelectValue placeholder="الخيار" />
                    </SelectTrigger>
                    <SelectContent>
                      {variants.map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {[v.size, v.color].filter(Boolean).join(" / ") || "افتراضي"} ({v.stock_quantity})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} aria-label="الكمية" />
                )}

                {product?.has_variants ? (
                  <Input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} aria-label="الكمية" />
                ) : (
                  <div className="hidden sm:block" />
                )}

                <Button type="button" variant="outline" onClick={addLine} className="gap-1.5 border-navy-200">
                  <Plus className="h-4 w-4" /> إضافة
                </Button>
              </div>

              {lines.length === 0 ? (
                <p className="rounded-lg border border-dashed border-navy-200 py-6 text-center text-sm text-navy-400">
                  لم تتم إضافة منتجات بعد
                </p>
              ) : (
                <div className="divide-y divide-navy-100">
                  {lines.map((line) => (
                    <div key={line.key} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-navy-900">{line.name}</p>
                        <p className="text-xs text-navy-400">
                          {line.variant_label || "—"} × {line.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="num text-sm font-semibold">{formatMoney(line.unit_price * line.quantity)}</span>
                        <button
                          type="button"
                          onClick={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
                          className="text-red-500 hover:text-red-600"
                          aria-label="حذف"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">ملخص الطلب</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label>سعر التوصيل</Label>
                <Input type="number" min={0} value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>شركة التوصيل</Label>
                <Select value={deliveryCompanyId} onValueChange={setDeliveryCompanyId}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختياري" />
                  </SelectTrigger>
                  <SelectContent>
                    {companies.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>طريقة الدفع</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.filter((m) => m.value !== "online").map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>ملاحظات</Label>
                <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>

              <div className="space-y-1.5 border-t border-navy-100 pt-3 text-sm">
                <div className="flex justify-between text-navy-600">
                  <span>المجموع الفرعي</span>
                  <span className="num">{formatMoney(subtotal)}</span>
                </div>
                <div className="flex justify-between text-navy-600">
                  <span>التوصيل</span>
                  <span className="num">{formatMoney(deliveryFee)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-navy-900">
                  <span>الإجمالي</span>
                  <span className="num">{formatMoney(total)}</span>
                </div>
              </div>

              <Button type="submit" className="w-full bg-brand-600 hover:bg-brand-700" disabled={mutation.isPending}>
                {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                حفظ الطلب
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}