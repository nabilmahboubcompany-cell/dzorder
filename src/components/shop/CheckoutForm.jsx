import { useEffect, useMemo, useState } from "react";
import { Banknote, Check, ChevronLeft, MapPin, Package, Phone, ShieldCheck, Store, Truck, User } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import OrderField from "@/components/shop/order/OrderField";
import OrderSection from "@/components/shop/order/OrderSection";
import OrderSubmit from "@/components/shop/order/OrderSubmit";
import PaymentCard from "@/components/shop/order/PaymentCard";
import { FIELD_BASE, FIELD_HEIGHT } from "@/components/shop/order/theme";
import { PHONE_ERROR_AR, isValidDzPhone } from "@/lib/phone";
import { storePaymentLabel } from "@/lib/storefront-i18n";
import { formatMoney } from "@/lib/constants";
import { cn } from "@/lib/utils";

const savedKey = (slug) => `dz_customer_${slug}`;

// نموذج الطلب على خطوتين: المعلومات ثم المراجعة والتأكيد.
export default function CheckoutForm({
  store,
  t,
  skin,
  form,
  setForm,
  wilayas = [],
  wilaya,
  cart,
  coupon,
  deliveryFee,
  freeDelivery,
  total,
  pending,
  methods,
  onSubmit,
}) {
  const [step, setStep] = useState(1);
  const [phoneError, setPhoneError] = useState("");
  const isOffice = form.delivery_type === "office";
  const offices = wilaya?.offices || [];

  // بيانات الزبون السابقة: تُملأ تلقائياً في الطلب التالي.
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(savedKey(store.slug)) || "null");
      if (saved?.phone) {
        setForm((prev) => ({
          ...prev,
          full_name: prev.full_name || saved.full_name || "",
          phone: prev.phone || saved.phone || "",
          secondary_phone: prev.secondary_phone || saved.secondary_phone || "",
          wilaya_code: prev.wilaya_code || saved.wilaya_code || "",
          municipality: prev.municipality || saved.municipality || "",
          address: prev.address || saved.address || "",
          delivery_type: prev.delivery_type || saved.delivery_type || "home",
        }));
      }
    } catch {
      // تخزين غير متاح — النموذج يعمل عادياً.
    }
  }, [store.slug]);

  const savings = useMemo(
    () =>
      cart.items.reduce(
        (sum, line) => sum + Math.max(0, (Number(line.base_price) || 0) - (Number(line.price) || 0)) * line.quantity,
        0,
      ),
    [cart.items],
  );

  const goReview = () => {
    if (!form.full_name.trim()) {
      toast.error("أدخل الاسم الكامل");
      return;
    }
    if (!isValidDzPhone(form.phone)) {
      setPhoneError(PHONE_ERROR_AR);
      return;
    }
    setPhoneError("");
    if (!form.wilaya_code) {
      toast.error("اختر الولاية");
      return;
    }
    if (isOffice && !form.office_name) {
      toast.error("اختر مكتب التوصيل");
      return;
    }
    if (!isOffice && !form.address.trim()) {
      toast.error("أدخل عنوان التوصيل");
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = (event) => {
    event.preventDefault();
    if (!isValidDzPhone(form.phone)) {
      setStep(1);
      setPhoneError(PHONE_ERROR_AR);
      return;
    }
    try {
      window.localStorage.setItem(
        savedKey(store.slug),
        JSON.stringify({
          full_name: form.full_name,
          phone: form.phone,
          secondary_phone: form.secondary_phone,
          wilaya_code: form.wilaya_code,
          municipality: form.municipality,
          address: form.address,
          delivery_type: form.delivery_type,
        }),
      );
    } catch {
      // تجاهل: الحفظ التلقائي ميزة إضافية.
    }
    onSubmit();
  };

  return (
    <form
      onSubmit={submit}
      style={skin.style}
      className="h-fit scroll-mt-24 rounded-[22px] border border-[#E7E1D9] bg-white p-5 sm:p-7"
    >
      <div className="flex items-center gap-2">
        {[1, 2].map((index) => (
          <div key={index} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                step >= index ? "bg-[var(--of-accent)] text-white" : "bg-black/[0.06] text-black/40",
              )}
            >
              {step > index ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index}
            </span>
            <span className={cn("text-[11.5px] font-semibold", step >= index ? "text-[#1E1B18]" : "text-black/40")}>
              {index === 1 ? t("delivery_info") : t("review_order")}
            </span>
            {index === 1 ? <span className="h-px flex-1 bg-black/10" /> : null}
          </div>
        ))}
      </div>

      {step === 1 ? (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--of-accent-soft)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--of-accent)]">
              <ShieldCheck className="h-4 w-4" /> {t("no_account")}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#6B645C]">
              <Banknote className="h-3.5 w-3.5" /> {storePaymentLabel(store, methods[0])}
            </span>
          </div>

          <h2 className="mt-3 font-display text-[24px] font-extrabold leading-tight text-[#1E1B18]">
            {t("delivery_info")}
          </h2>

          <OrderSection step={1} title={t("contact_info")} className="mt-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <OrderField label={t("full_name")} required icon={<User className="h-4 w-4" />}>
                <Input
                  autoComplete="name"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className={cn(FIELD_BASE, FIELD_HEIGHT, "ps-11 pe-4")}
                />
              </OrderField>
              <OrderField label={t("phone")} required icon={<Phone className="h-4 w-4" />}>
                <Input
                  dir="ltr"
                  inputMode="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => {
                    setForm({ ...form, phone: e.target.value });
                    if (phoneError) setPhoneError("");
                  }}
                  onBlur={() => setPhoneError(form.phone && !isValidDzPhone(form.phone) ? PHONE_ERROR_AR : "")}
                  placeholder="0555000000"
                  aria-invalid={Boolean(phoneError)}
                  className={cn(
                    FIELD_BASE,
                    FIELD_HEIGHT,
                    "ps-11 pe-4 text-start",
                    phoneError && "border-red-400 focus-visible:ring-red-300",
                  )}
                />
                {phoneError ? <p className="mt-1 text-[11px] font-medium text-red-600">{phoneError}</p> : null}
              </OrderField>
              <OrderField
                label={t("secondary_phone")}
                optional
                optionalLabel={t("optional")}
                icon={<Phone className="h-4 w-4" />}
              >
                <Input
                  dir="ltr"
                  inputMode="tel"
                  value={form.secondary_phone}
                  onChange={(e) => setForm({ ...form, secondary_phone: e.target.value })}
                  className={cn(FIELD_BASE, FIELD_HEIGHT, "ps-11 pe-4 text-start")}
                />
              </OrderField>
            </div>
          </OrderSection>

          <OrderSection step={2} title={t("delivery_address")} className="mt-7">
            <div className="mb-4 grid grid-cols-2 gap-2">
              {[
                { value: "home", label: t("delivery_home"), icon: Truck },
                { value: "office", label: t("delivery_office"), icon: Store },
              ].map((option) => {
                const active = (form.delivery_type || "home") === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setForm({ ...form, delivery_type: option.value })}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-lg border px-2 py-2.5 text-[11.5px] font-semibold transition",
                      active
                        ? "border-[var(--of-accent)] bg-[var(--of-accent-soft)] text-[var(--of-accent)]"
                        : "border-black/10 text-black/55 hover:border-black/20",
                    )}
                  >
                    <option.icon className="h-4 w-4" /> {option.label}
                  </button>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <OrderField label={t("wilaya")} required icon={<MapPin className="h-4 w-4" />}>
                <Select
                  value={form.wilaya_code}
                  onValueChange={(value) => setForm({ ...form, wilaya_code: value, office_name: "" })}
                >
                  <SelectTrigger className={cn(FIELD_BASE, FIELD_HEIGHT, "justify-between ps-11 pe-4 text-start")}>
                    <SelectValue placeholder={t("choose_wilaya")} />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {wilayas.map((item) => (
                      <SelectItem key={item.code} value={item.code}>
                        <span className="num me-2 text-[#6B645C]">{item.code}</span>
                        {item.name_ar}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </OrderField>

              {isOffice ? (
                <OrderField label={t("choose_office")} required icon={<Store className="h-4 w-4" />}>
                  <Select
                    value={form.office_name}
                    onValueChange={(value) => setForm({ ...form, office_name: value })}
                    disabled={!offices.length}
                  >
                    <SelectTrigger className={cn(FIELD_BASE, FIELD_HEIGHT, "justify-between ps-11 pe-4 text-start")}>
                      <SelectValue placeholder={offices.length ? t("choose_office") : "لا توجد مكاتب مسجلة لهذه الولاية"} />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {offices.map((office, index) => (
                        <SelectItem key={`${office.name}-${index}`} value={office.name}>
                          {office.name}
                          {office.address ? <span className="text-[#6B645C]"> — {office.address}</span> : null}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </OrderField>
              ) : (
                <OrderField
                  label={t("municipality")}
                  optional
                  optionalLabel={t("optional")}
                  icon={<MapPin className="h-4 w-4" />}
                >
                  <Input
                    value={form.municipality}
                    onChange={(e) => setForm({ ...form, municipality: e.target.value })}
                    className={cn(FIELD_BASE, FIELD_HEIGHT, "ps-11 pe-4")}
                  />
                </OrderField>
              )}

              {!isOffice ? (
                <OrderField label={t("address")} required full icon={<MapPin className="h-4 w-4" />}>
                  <Textarea
                    rows={2}
                    autoComplete="address-line1"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className={cn(FIELD_BASE, "min-h-[78px] px-4 py-3 ps-11")}
                  />
                </OrderField>
              ) : null}
            </div>
          </OrderSection>

          <OrderSection step={3} title={t("extra_details")} className="mt-7">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <span className="text-[13.5px] font-semibold text-[#1E1B18]">{t("payment_method")}</span>
                <PaymentCard label={storePaymentLabel(store, methods[0])} />
              </div>
              <OrderField label={t("seller_note")} optional optionalLabel={t("optional")}>
                <Textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className={cn(FIELD_BASE, "min-h-[70px] px-4 py-3")}
                />
              </OrderField>
            </div>
          </OrderSection>

          <button
            type="button"
            onClick={goReview}
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--of-accent)] text-[14px] font-bold text-white hover:opacity-90"
          >
            {t("review_order")} <ChevronLeft className="h-4 w-4" />
          </button>
        </>
      ) : (
        <>
          <h2 className="mt-4 font-display text-[24px] font-extrabold leading-tight text-[#1E1B18]">
            {t("review_order")}
          </h2>

          <div className="mt-4 space-y-3 text-[12.5px]">
            <div className="rounded-xl border border-black/[0.08] p-3.5">
              <p className="text-[11px] font-semibold text-black/45">{t("contact_info")}</p>
              <p className="mt-1 font-semibold text-[#1E1B18]">{form.full_name}</p>
              <p className="num mt-0.5 text-black/60" dir="ltr">
                {form.phone}
                {form.secondary_phone ? ` · ${form.secondary_phone}` : ""}
              </p>
            </div>

            <div className="rounded-xl border border-black/[0.08] p-3.5">
              <p className="text-[11px] font-semibold text-black/45">{t("delivery_address")}</p>
              <p className="mt-1 font-semibold text-[#1E1B18]">
                {wilaya?.name_ar || "—"}
                {form.municipality ? ` — ${form.municipality}` : ""}
              </p>
              <p className="mt-0.5 text-black/60">
                {isOffice ? `${t("delivery_office")}: ${form.office_name}` : form.address}
              </p>
            </div>

            <div className="rounded-xl border border-black/[0.08] p-3.5">
              <p className="text-[11px] font-semibold text-black/45">{t("cart")}</p>
              <div className="mt-1.5 space-y-1">
                {cart.items.map((line) => (
                  <div key={`${line.product_id}-${line.variant_id || ""}`} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5 text-black/70">
                      <Package className="h-3.5 w-3.5 shrink-0 text-black/35" />
                      <span className="truncate">
                        {line.name} × {line.quantity}
                      </span>
                    </span>
                    <span className="num shrink-0 font-semibold">{formatMoney(line.price * line.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1 rounded-xl bg-black/[0.03] p-3.5">
              <div className="flex justify-between text-black/60">
                <span>{t("subtotal")}</span>
                <span className="num">{formatMoney(cart.subtotal)}</span>
              </div>
              {coupon ? (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    {t("discount")} ({coupon.code})
                  </span>
                  <span className="num">-{formatMoney(coupon.discount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-black/60">
                <span>{t("delivery_fee")}</span>
                <span className="num">{freeDelivery ? t("free") : formatMoney(deliveryFee)}</span>
              </div>
              {savings > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span>{t("savings")}</span>
                  <span className="num">{formatMoney(savings)}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-black/10 pt-1.5 text-[15px] font-extrabold text-[#1E1B18]">
                <span>{t("total")}</span>
                <span className="num">{formatMoney(total)}</span>
              </div>
            </div>

            <div className="rounded-xl border border-black/[0.08] p-3.5">
              <p className="text-[11px] font-semibold text-black/45">{t("payment_method")}</p>
              <p className="mt-1 font-semibold text-[#1E1B18]">{storePaymentLabel(store, methods[0])}</p>
              {form.notes ? <p className="mt-1.5 text-[11.5px] text-black/55">{form.notes}</p> : null}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="h-11 rounded-xl border border-black/15 px-4 text-[12.5px] font-semibold text-black/60 hover:bg-black/[0.03]"
            >
              تعديل المعلومات
            </button>
          </div>

          <OrderSubmit
            label={t("confirm_order")}
            total={formatMoney(total)}
            pending={pending}
            note={t("no_account_note")}
            height={skin.height}
            fontSize={skin.fontSize}
            labels={{ cod: storePaymentLabel(store, methods[0]), noAccount: t("no_account") }}
          />
        </>
      )}
    </form>
  );
}