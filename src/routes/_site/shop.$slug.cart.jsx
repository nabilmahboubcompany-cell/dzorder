import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Banknote, MapPin, Minus, Package, Phone, Plus, ShieldCheck, ShoppingBag, Trash2, User } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getPublicStore, placePublicOrder } from "@/lib/public-fns";
import { getDeviceId } from "@/lib/device";
import { captureAbandonedCart } from "@/lib/recovery-fns";
import StoreTracking from "@/components/shop/StoreTracking";
import { trackPixel } from "@/lib/pixels";
import { useCart } from "@/lib/cart";
import { PAYMENT_METHODS, formatMoney } from "@/lib/constants";
import { Image } from "@/components/ui/image";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CouponField from "@/components/shop/CouponField";
import CheckoutForm from "@/components/shop/CheckoutForm";
import StoreHeader from "@/components/shop/StoreHeader";
import StoreFooter from "@/components/shop/StoreFooter";
import OrderField from "@/components/shop/order/OrderField";
import OrderSection from "@/components/shop/order/OrderSection";
import OrderSubmit from "@/components/shop/order/OrderSubmit";
import PaymentCard from "@/components/shop/order/PaymentCard";
import { FIELD_BASE, FIELD_HEIGHT, orderFormTheme } from "@/components/shop/order/theme";
import { resolveStoreTheme, themeStyle } from "@/lib/storefront-theme";
import { storeDir, storePaymentLabel, storeT } from "@/lib/storefront-i18n";
import { resolveOrderForm } from "@/lib/order-form";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/shop/$slug/cart")({
  loader: ({ params }) => getPublicStore({ data: { slug: params.slug } }),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `السلة — ${loaderData.store.name}` : "السلة" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

const emptyForm = {
  full_name: "",
  phone: "",
  secondary_phone: "",
  wilaya_code: "",
  municipality: "",
  address: "",
  notes: "",
  delivery_type: "home",
  office_name: "",
};

function CartPage() {
  const data = Route.useLoaderData();
  const t = storeT(data?.store);
  const navigate = useNavigate();
  const cart = useCart(data?.store?.slug || "");
  const [form, setForm] = useState(emptyForm);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [coupon, setCoupon] = useState(null);

  const { data: wilayas = [] } = useQuery({
    queryKey: ["wilayas"],
    queryFn: async () => (await base44.entities.Wilaya.list({ sort: "code", limit: 100 })).items ?? [],
    staleTime: Infinity,
  });

  const mutation = useMutation({
    mutationFn: (payload) => placePublicOrder({ data: payload }),
    onSuccess: (result) => {
      cart.clear();
      if (result?.payment_url) {
        window.location.href = result.payment_url;
        return;
      }
      navigate({ to: "/order-confirmation/$token", params: { token: result.tracking_token } });
    },
    onError: (error) => toast.error(error?.message || "تعذر إرسال الطلب، حاول مرة أخرى"),
  });

  useEffect(() => {
    if (cart.items.length) {
      trackPixel("InitiateCheckout", { value: cart.subtotal, currency: "DZD", num_items: cart.items.length });
    }
  }, []);

  useEffect(() => {
    if (!data?.store || !cart.items.length) return;
    const phone = String(form.phone || "").replace(/\D/g, "");
    if (phone.length < 9) return;
    const timer = setTimeout(() => {
      captureAbandonedCart({
        data: {
          slug: data.store.slug,
          customer_name: form.full_name || null,
          phone,
          wilaya_code: form.wilaya_code || null,
          items: cart.items.map((line) => ({
            name: line.name,
            quantity: line.quantity,
            price: line.price,
          })),
          subtotal: cart.subtotal,
        },
      }).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [data?.store, form.phone, form.wilaya_code, form.full_name, cart.items, cart.subtotal]);

  if (!data) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-black/85">المتجر غير متوفر</h1>
        <Link to="/" className="mt-6 inline-flex rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white">
          العودة للرئيسية
        </Link>
      </div>
    );
  }

  const { store } = data;
  const theme = resolveStoreTheme(store);
  const orderForm = resolveOrderForm(store.product_form);
  const skin = orderFormTheme(store, orderForm);
  const wilaya = wilayas.find((item) => item.code === form.wilaya_code);
  const freeThreshold = Number(store.free_delivery_threshold) || 0;
  const giftThreshold = Number(store.gift_threshold) || 0;
  const freeDelivery = freeThreshold > 0 && cart.subtotal >= freeThreshold;
  const deliveryFee = cart.items.length
    ? freeDelivery
      ? 0
      : wilaya?.delivery_fee_default ?? store.default_delivery_fee ?? 500
    : 0;
  const total = Math.max(0, cart.subtotal - (coupon?.discount || 0) + deliveryFee);
  const remainingForFree = Math.max(0, freeThreshold - cart.subtotal);
  const savings = cart.items.reduce(
    (sum, line) => sum + Math.max(0, (Number(line.base_price) || 0) - (Number(line.price) || 0)) * line.quantity,
    0,
  );
  const freeProgress = freeThreshold > 0 ? Math.min(100, Math.round((cart.subtotal / freeThreshold) * 100)) : 0;
  // المتاجر تعمل بالدفع عند الاستلام فقط؛ الدفع الإلكتروني مخصص لاشتراكات المنصة.
  const methods = PAYMENT_METHODS.filter((method) => method.value === "cod");

  const submit = () => {
    if (!cart.items.length) {
      toast.error(t("empty_cart"));
      return;
    }
    if (!form.full_name || !form.phone || !form.wilaya_code) {
      toast.error(t("fill_required"));
      return;
    }
    if (form.delivery_type === "office" && !form.office_name) {
      toast.error("اختر مكتب التوصيل");
      return;
    }
    if (form.delivery_type !== "office" && !form.address) {
      toast.error("أدخل عنوان التوصيل");
      return;
    }
    mutation.mutate({
      slug: store.slug,
      items: cart.items.map((line) => ({
        product_id: line.product_id,
        variant_id: line.variant_id || null,
        quantity: line.quantity,
      })),
      full_name: form.full_name,
      phone: form.phone,
      secondary_phone: form.secondary_phone || null,
      wilaya_code: form.wilaya_code,
      municipality: form.municipality || null,
      address: form.delivery_type === "office" ? `استلام من مكتب: ${form.office_name}` : form.address,
      delivery_type: form.delivery_type || "home",
      office_name: form.delivery_type === "office" ? form.office_name : null,
      payment_method: methods.some((m) => m.value === paymentMethod) ? paymentMethod : methods[0]?.value ?? "cod",
      notes: form.notes || null,
      coupon_code: coupon?.code || null,
      origin: window.location.origin,
      device_token: getDeviceId(),
    });
  };

  return (
    <div className="min-h-screen" dir={storeDir(store)} style={themeStyle(theme)}>
      <StoreHeader store={store} />
      <StoreTracking store={store} />

      <div className="container-page py-8">
        <Link
          to="/shop/$slug"
          params={{ slug: store.slug }}
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-black/50 hover:text-black/80"
        >
          <ArrowRight className="h-3.5 w-3.5" /> {t("continue_shopping")} — {store.name}
        </Link>

        <h1 className="font-display text-2xl font-bold text-black/85">{t("cart")}</h1>

        {theme.hasCart === false ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-4 py-3 text-[12px] font-medium leading-6 text-amber-800">
            <span>{t("cart_disabled_note")}</span>
            <Link
              to="/shop/$slug"
              params={{ slug: store.slug }}
              className="rounded-full bg-amber-800 px-3.5 py-1.5 text-[11.5px] font-semibold text-white"
            >
              {t("continue_shopping")}
            </Link>
          </div>
        ) : null}

        {cart.items.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-black/10 bg-white py-16 text-center">
            <ShoppingBag className="mx-auto h-9 w-9 text-black/25" />
            <p className="mt-3 text-sm font-medium text-black/60">{t("empty_cart")}</p>
            <p className="mt-1 text-xs text-black/40">{t("empty_cart_hint")}</p>
            <Link
              to="/shop/$slug"
              params={{ slug: store.slug }}
              className="mt-5 inline-flex rounded-full px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--shop-primary)" }}
            >
              {t("browse_products")}
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-3">
              {cart.items.map((line) => (
                <div key={`${line.product_id}-${line.variant_id || ""}`} className="flex gap-3 rounded-2xl border border-black/[0.07] bg-white p-3">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-black/[0.04]">
                    {line.image_url ? (
                      <Image src={line.image_url} alt={line.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center text-black/25">
                        <Package className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-black/85">{line.name}</p>
                    {line.variant_label ? <p className="mt-0.5 text-xs text-black/50">{line.variant_label}</p> : null}
                    <p className="num mt-1 text-sm font-bold" style={{ color: "var(--shop-primary)" }}>{formatMoney(line.price)}</p>
                    {Number(line.base_price) > line.price ? (
                      <p className="num mt-0.5 text-[11px] font-semibold text-emerald-700">
                        {t("you_save")} {formatMoney((Number(line.base_price) - line.price) * line.quantity)}
                        <span className="ms-1.5 font-normal text-black/35 line-through">
                          {formatMoney(Number(line.base_price) * line.quantity)}
                        </span>
                      </p>
                    ) : null}
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex items-center rounded-lg border border-black/10">
                        <button
                          type="button"
                          onClick={() => cart.setQuantity(line, line.quantity - 1)}
                          className="grid h-7 w-7 place-items-center text-black/60 hover:bg-black/[0.04] disabled:opacity-40"
                          disabled={line.quantity <= 1}
                          aria-label={t("decrease_qty")}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="num w-8 text-center text-xs font-semibold">{line.quantity}</span>
                        <button
                          type="button"
                          onClick={() => cart.setQuantity(line, line.quantity + 1)}
                          className="grid h-7 w-7 place-items-center text-black/60 hover:bg-black/[0.04] disabled:opacity-40"
                          disabled={line.quantity >= (line.stock_quantity || 1)}
                          aria-label={t("increase_qty")}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => cart.remove(line)}
                        className="flex items-center gap-1 text-[11px] font-medium text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> {t("remove")}
                      </button>
                    </div>
                  </div>
                  <p className="num shrink-0 text-sm font-bold text-black/85">{formatMoney((line.price || 0) * line.quantity)}</p>
                </div>
              ))}

              <div className="rounded-2xl border border-black/[0.07] bg-white p-4 text-sm">
                <div className="mb-3">
                  <CouponField
                    storeSlug={store.slug}
                    subtotal={cart.subtotal}
                    applied={coupon}
                    onChange={setCoupon}
                    t={t}
                    phone={form.phone}
                    items={cart.items.map((line) => ({
                      product_id: line.product_id,
                      quantity: line.quantity,
                      price: line.price,
                    }))}
                  />
                </div>
                {freeThreshold > 0 ? (
                  <div className="mb-2 rounded-lg bg-black/[0.04] px-3 py-2">
                    <p className="text-[11px] font-medium text-black/70">
                      {freeDelivery
                        ? t("free_delivery_active")
                        : t("add_for_free_delivery").replace("{x}", formatMoney(remainingForFree))}
                    </p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${freeProgress}%`, backgroundColor: "var(--shop-primary)" }}
                      />
                    </div>
                  </div>
                ) : null}
                {giftThreshold > 0 ? (
                  <div className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
                    {cart.subtotal >= giftThreshold
                      ? t("gift_got").replace("{x}", store.gift_product_name || "—")
                      : t("add_for_gift").replace("{x}", formatMoney(giftThreshold - cart.subtotal))}
                  </div>
                ) : null}
                <div className="flex justify-between text-black/60">
                  <span>{t("subtotal")}</span>
                  <span className="num">{formatMoney(cart.subtotal)}</span>
                </div>
                <div className="mt-1 flex justify-between text-black/60">
                  <span>
                    {t("delivery_fee")}
                    {form.wilaya_code ? "" : t("delivery_by_wilaya")}
                  </span>
                  <span className="num">{freeDelivery ? t("free") : formatMoney(deliveryFee)}</span>
                </div>
                {coupon ? (
                  <div className="mt-1 flex justify-between font-medium text-emerald-700">
                    <span>
                      {t("discount")} ({coupon.code})
                    </span>
                    <span className="num">-{formatMoney(coupon.discount)}</span>
                  </div>
                ) : null}
                {savings > 0 ? (
                  <div className="mt-1 flex justify-between font-medium text-emerald-700">
                    <span>{t("savings")}</span>
                    <span className="num">{formatMoney(savings)}</span>
                  </div>
                ) : null}
                <div className="mt-2 flex justify-between border-t border-black/[0.07] pt-2 text-base font-bold text-black/85">
                  <span>{t("total")}</span>
                  <span className="num">{formatMoney(total)}</span>
                </div>
              </div>
            </div>

            <CheckoutForm
              store={store}
              t={t}
              skin={skin}
              form={form}
              setForm={setForm}
              wilayas={wilayas}
              wilaya={wilaya}
              cart={cart}
              coupon={coupon}
              deliveryFee={deliveryFee}
              freeDelivery={freeDelivery}
              total={total}
              pending={mutation.isPending}
              methods={methods}
              onSubmit={submit}
            />
          </div>
        )}
      </div>

      <StoreFooter store={store} />
    </div>
  );
}