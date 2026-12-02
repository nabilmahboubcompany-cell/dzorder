import { useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Banknote, Gift, MapPin, Phone, ShieldCheck, Truck, User } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { placePublicOrder } from "@/lib/public-fns";
import { getDeviceId } from "@/lib/device";
import { formatMoney } from "@/lib/constants";
import { isValidDzPhone } from "@/lib/phone";
import { storePaymentLabel, storeT } from "@/lib/storefront-i18n";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CouponField from "@/components/shop/CouponField";
import CustomOrderFields from "@/components/shop/CustomOrderFields";
import OrderField from "@/components/shop/order/OrderField";
import OrderSection from "@/components/shop/order/OrderSection";
import OrderSummary from "@/components/shop/order/OrderSummary";
import OrderSubmit from "@/components/shop/order/OrderSubmit";
import PaymentCard from "@/components/shop/order/PaymentCard";
import QuantityStepper from "@/components/shop/order/QuantityStepper";
import { FIELD_BASE, FIELD_HEIGHT, orderFormTheme } from "@/components/shop/order/theme";
import { customFields, resolveOrderForm, validateAnswers } from "@/lib/order-form";
import { cn } from "@/lib/utils";

const COD = { value: "cod", label: "الدفع عند الاستلام" };

const emptyForm = {
  full_name: "",
  phone: "",
  secondary_phone: "",
  wilaya_code: "",
  municipality: "",
  address: "",
  notes: "",
};

export default function ProductOrderForm({
  store,
  product,
  variant,
  quantity,
  unitPrice,
  setQuantity,
  allowQuantity = true,
  bump = null,
  bundle = null,
}) {
  const navigate = useNavigate();
  const t = storeT(store);
  const [form, setForm] = useState(emptyForm);
  const [withBump, setWithBump] = useState(false);
  const [coupon, setCoupon] = useState(null);
  const [phoneError, setPhoneError] = useState("");
  const [contactHint, setContactHint] = useState("");
  const [customValues, setCustomValues] = useState({});
  const startedAt = useRef(Date.now());

  // فورم الطلب قابل للتخصيص من الاستوديو: العناوين، الخانات، الأنواع والشكل.
  const orderForm = useMemo(() => resolveOrderForm(store?.product_form), [store?.product_form]);
  const skin = useMemo(() => orderFormTheme(store, orderForm), [store, orderForm]);
  const answerFields = useMemo(() => customFields(orderForm), [orderForm]);
  const answers = answerFields.map((field) => ({
    key: field.key,
    value: customValues[field.key] ?? field.default_value ?? "",
  }));
  const meta = (key) =>
    orderForm.fields.find((item) => item.key === key) || { enabled: true, required: false, label: "" };
  const extraRequired = ["secondary_phone", "municipality", "notes"].filter(
    (key) => meta(key).enabled && meta(key).required,
  );
  // خانات التوصيل يتحكم فيها التاجر: قد تكون الولاية أو العنوان معطّلة في فورم متجره.
  const deliveryFieldsEnabled = ["wilaya_code", "municipality", "address"].some((key) => meta(key).enabled);
  const requiredDelivery = ["wilaya_code", "address"].filter((key) => meta(key).enabled && meta(key).required);
  const codLabel = storePaymentLabel(store, COD);

  const { data: wilayas = [] } = useQuery({
    queryKey: ["wilayas"],
    queryFn: async () => (await base44.entities.Wilaya.list({ sort: "code", limit: 100 })).items ?? [],
    staleTime: Infinity,
  });

  // البلديات تُحمَّل حسب الولاية المختارة: قائمة منسدلة بدل كتابة حرة.
  const { data: municipalities = [] } = useQuery({
    queryKey: ["municipalities", form.wilaya_code],
    queryFn: async () =>
      (await base44.entities.Municipality.filter({ wilaya_code: form.wilaya_code }, { sort: "name_ar", limit: 200 })).items ?? [],
    enabled: Boolean(form.wilaya_code),
    staleTime: Infinity,
  });

  const wilaya = wilayas.find((item) => item.code === form.wilaya_code);
  const freeThreshold = Number(store.free_delivery_threshold) || 0;
  const freeDelivery = freeThreshold > 0 && unitPrice * quantity >= freeThreshold;
  const deliveryFee = freeDelivery ? 0 : wilaya?.delivery_fee_default ?? store.default_delivery_fee ?? 500;
  const bumpPrice = bump ? Number(bump.price) || 0 : 0;
  const withBumpNow = Boolean(withBump && bump && bumpPrice > 0);
  const total = Math.max(0, unitPrice * quantity + (withBumpNow ? bumpPrice : 0) - (coupon?.discount || 0) + deliveryFee);
  const deliveryEstimate = wilaya?.delivery_days ? `التوصيل إلى ${wilaya.name_ar} خلال ${wilaya.delivery_days} أيام` : "";

  const mutation = useMutation({
    mutationFn: (payload) => placePublicOrder({ data: payload }),
    onSuccess: (result) => {
      if (result?.payment_url) {
        window.location.href = result.payment_url;
        return;
      }
      navigate({ to: "/order-confirmation/$token", params: { token: result.tracking_token } });
    },
    onError: (error) => toast.error(error?.message || t("order_error")),
  });

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = (event) => {
    event.preventDefault();
    if (product.has_variants && !variant) {
      toast.error(t("pick_variant_first"));
      return;
    }
    if (
      !form.full_name.trim() ||
      !form.phone.trim() ||
      requiredDelivery.some((key) => !String(form[key] || "").trim())
    ) {
      toast.error(t("fill_required"));
      return;
    }
    if (!isValidDzPhone(form.phone)) {
      setPhoneError(t("phone_invalid"));
      return;
    }
    if (extraRequired.some((key) => !String(form[key] || "").trim())) {
      toast.error(t("fill_required"));
      return;
    }
    const checked = validateAnswers(orderForm, answers);
    if (!checked.ok) {
      toast.error(checked.error);
      return;
    }
    setPhoneError("");
    mutation.mutate({
      slug: store.slug,
      items: [{ product_id: product.id, variant_id: variant?.id || null, quantity }],
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      secondary_phone: form.secondary_phone?.trim() || null,
      wilaya_code: form.wilaya_code || null,
      municipality: form.municipality || null,
      address: form.address.trim() || null,
      payment_method: COD.value,
      notes: form.notes || null,
      custom_answers: checked.answers,
      coupon_code: coupon?.code || null,
      bump_id: withBumpNow ? bump.id : null,
      bundle_label: bundle ? bundle.name || bundle.label || "" : null,
      origin: window.location.origin,
      contact_hint: contactHint,
      elapsed_ms: Date.now() - startedAt.current,
      device_token: getDeviceId(),
    });
  };

  const labels = {
    subtotal: t("subtotal"),
    delivery: t("delivery_fee"),
    discount: t("discount"),
    total: t("total"),
    free: t("free"),
    quantity: t("quantity"),
  };

  return (
    <form
      id="product-order"
      onSubmit={submit}
      style={skin.style}
      className="scroll-mt-24 rounded-[22px] border border-[#E7E1D9] bg-white p-5 sm:p-7 lg:shadow-[0_12px_40px_-28px_rgba(30,27,24,0.45)]"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--of-accent-soft)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--of-accent)]">
          <ShieldCheck className="h-4 w-4" />
          {t("no_account")}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[12px] text-[#6B645C]">
          <Banknote className="h-3.5 w-3.5" />
          {codLabel}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {[
          { icon: ShieldCheck, label: "بياناتك محفوظة" },
          { icon: Truck, label: "توصيل لكل الولايات" },
          { icon: Banknote, label: "الدفع عند الاستلام" },
        ].map(({ icon: Icon, label }) => (
          <span
            key={label}
            className="inline-flex items-center gap-1 rounded-full bg-[#F6F3EE] px-2.5 py-1 text-[10.5px] font-medium text-[#5A544C]"
          >
            <Icon className="h-3 w-3" />
            {label}
          </span>
        ))}
      </div>

      <h2 className="mt-3 font-display text-[26px] font-extrabold leading-tight text-[#1E1B18] sm:text-[30px]">
        {orderForm.title}
      </h2>
      {orderForm.subtitle ? (
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#6B645C]">{orderForm.subtitle}</p>
      ) : null}

      <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <input
          tabIndex={-1}
          autoComplete="off"
          value={contactHint}
          onChange={(event) => setContactHint(event.target.value)}
          placeholder="اتركه فارغاً"
        />
      </div>

      <OrderSection step={1} title={t("contact_info")} className="mt-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <OrderField label={meta("full_name").label} required htmlFor="of-name" icon={<User className="h-4 w-4" />}>
            <Input
              id="of-name"
              autoComplete="name"
              value={form.full_name}
              onChange={(event) => setField("full_name", event.target.value)}
              maxLength={80}
              className={cn(FIELD_BASE, FIELD_HEIGHT, "ps-11 pe-4")}
            />
          </OrderField>

          <OrderField
            label={meta("phone").label}
            required
            htmlFor="of-phone"
            icon={<Phone className="h-4 w-4" />}
            error={phoneError}
            hint={phoneError ? "" : "0555 00 00 00"}
            valid={!!form.phone && isValidDzPhone(form.phone)}
          >
            <Input
              id="of-phone"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0555000000"
              value={form.phone}
              onChange={(event) => {
                setField("phone", event.target.value);
                if (phoneError) setPhoneError("");
              }}
              onBlur={() => {
                if (form.phone.trim() && !isValidDzPhone(form.phone)) setPhoneError(t("phone_invalid"));
              }}
              maxLength={20}
              aria-invalid={!!phoneError}
              className={cn(FIELD_BASE, FIELD_HEIGHT, "ps-11 pe-10 text-start")}
            />
          </OrderField>

          {meta("secondary_phone").enabled ? (
            <OrderField
              label={meta("secondary_phone").label}
              required={meta("secondary_phone").required}
              optional={!meta("secondary_phone").required}
              htmlFor="of-phone2"
              icon={<Phone className="h-4 w-4" />}
            >
              <Input
                id="of-phone2"
                dir="ltr"
                inputMode="tel"
                autoComplete="tel-national"
                value={form.secondary_phone}
                onChange={(event) => setField("secondary_phone", event.target.value)}
                maxLength={20}
                className={cn(FIELD_BASE, FIELD_HEIGHT, "ps-11 pe-4 text-start")}
              />
            </OrderField>
          ) : null}
        </div>
      </OrderSection>

      {deliveryFieldsEnabled ? (
      <OrderSection step={2} title={t("delivery_address")} className="mt-7">
        <div className="grid gap-4 sm:grid-cols-2">
          {meta("wilaya_code").enabled ? (
          <OrderField
            label={meta("wilaya_code").label}
            required={meta("wilaya_code").required}
            optional={!meta("wilaya_code").required}
            icon={<MapPin className="h-4 w-4" />}
          >
            <Select
              value={form.wilaya_code}
              onValueChange={(value) => {
                setForm((prev) => ({ ...prev, wilaya_code: value, municipality: "" }));
              }}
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
          ) : null}

          {meta("municipality").enabled ? (
            <OrderField
              label={meta("municipality").label}
              required={meta("municipality").required}
              optional={!meta("municipality").required}
              htmlFor="of-city"
              icon={<MapPin className="h-4 w-4" />}
            >
              {municipalities.length ? (
                <Select
                  value={form.municipality}
                  onValueChange={(value) => setField("municipality", value)}
                  disabled={!form.wilaya_code}
                >
                  <SelectTrigger className={cn(FIELD_BASE, FIELD_HEIGHT, "justify-between ps-11 pe-4 text-start")}>
                    <SelectValue placeholder={form.wilaya_code ? "اختر البلدية" : t("choose_wilaya")} />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {municipalities.map((item) => (
                      <SelectItem key={item.id} value={item.name_ar}>
                        {item.name_ar}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id="of-city"
                  autoComplete="address-level2"
                  value={form.municipality}
                  onChange={(event) => setField("municipality", event.target.value)}
                  maxLength={80}
                  className={cn(FIELD_BASE, FIELD_HEIGHT, "ps-11 pe-4")}
                />
              )}
            </OrderField>
          ) : null}

          {meta("address").enabled ? (
          <OrderField
            label={meta("address").label}
            required={meta("address").required}
            optional={!meta("address").required}
            full
            htmlFor="of-address"
            icon={<MapPin className="h-4 w-4" />}
          >
            <Textarea
              id="of-address"
              rows={2}
              autoComplete="address-line1"
              value={form.address}
              onChange={(event) => setField("address", event.target.value)}
              maxLength={300}
              className={cn(FIELD_BASE, "min-h-[78px] px-4 py-3 ps-11")}
            />
          </OrderField>
          ) : null}
        </div>
      </OrderSection>
      ) : null}

      <OrderSection step={3} title={t("extra_details")} className="mt-7">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="text-[13.5px] font-semibold text-[#1E1B18]">{t("payment_method")}</span>
            <PaymentCard label={codLabel} />
          </div>

          {meta("notes").enabled ? (
            <OrderField
              label={meta("notes").label}
              required={meta("notes").required}
              optional={!meta("notes").required}
              htmlFor="of-notes"
            >
              <Textarea
                id="of-notes"
                rows={2}
                value={form.notes}
                onChange={(event) => setField("notes", event.target.value)}
                maxLength={400}
                className={cn(FIELD_BASE, "min-h-[70px] px-4 py-3")}
              />
            </OrderField>
          ) : null}

          {answerFields.length ? (
            <CustomOrderFields
              fields={answerFields}
              values={Object.fromEntries(
                answerFields.map((field) => [field.key, customValues[field.key] ?? field.default_value ?? ""]),
              )}
              onChange={(key, value) => setCustomValues((prev) => ({ ...prev, [key]: value }))}
              requiredMark={orderForm.required_mark}
              spacing={orderForm.spacing}
            />
          ) : null}
        </div>
      </OrderSection>

      {bump && bumpPrice > 0 ? (
        <label
          className={cn(
            "mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-dashed p-3.5 transition",
            withBumpNow ? "border-[var(--of-accent)] bg-[var(--of-accent-soft)]" : "border-[#E7E1D9] bg-white",
          )}
        >
          <input
            type="checkbox"
            checked={withBump}
            onChange={(event) => setWithBump(event.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-[var(--of-accent)]"
          />
          {bump.image ? (
            <img src={bump.image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
          ) : null}
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#1E1B18]">
              <Gift className="h-3.5 w-3.5" />
              {bump.title || `أضف ${bump.name}`}
            </span>
            <span className="mt-0.5 block text-[12px] text-[#6B645C]">
              {bump.name} — <b className="num">{formatMoney(bumpPrice)}</b>
            </span>
            {bump.description ? (
              <span className="mt-0.5 block text-[11px] leading-relaxed text-[#6B645C]">{bump.description}</span>
            ) : null}
          </span>
        </label>
      ) : null}

      <div className="mt-6">
        <CouponField
          storeSlug={store.slug}
          subtotal={unitPrice * quantity}
          applied={coupon}
          onChange={setCoupon}
          t={t}
        />
      </div>

      {bundle ? (
        <p className="mt-4 flex items-center gap-1.5 rounded-[12px] bg-[#FBF9F6] px-3 py-2 text-[12px] font-semibold text-[#1E1B18]">
          <Gift className="h-3.5 w-3.5" />
          {bundle.name || bundle.label || `باقة ${bundle.min_quantity}`}
          {(bundle.bundle_items || []).length ? (
            <span className="font-normal text-[#6B645C]">
              تشمل: {(bundle.bundle_items || []).map((item) => item.product_name).join("، ")}
            </span>
          ) : null}
        </p>
      ) : null}

      <OrderSummary
        image={product.images?.[0]}
        name={product.name}
        variant={variant ? [variant.size, variant.color].filter(Boolean).join(" / ") : ""}
        quantity={quantity}
        unitPrice={unitPrice}
        deliveryFee={deliveryFee}
        freeDelivery={freeDelivery}
        coupon={coupon}
        total={total}
        labels={labels}
        extra={withBumpNow && bump ? [{ label: bump.name, value: formatMoney(bumpPrice) }] : []}
        quantityControl={
          allowQuantity && setQuantity ? (
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              max={
                product.inventory_tracked === false
                  ? 50
                  : Math.max(1, product.has_variants ? variant?.stock_quantity ?? 0 : product.stock_quantity)
              }
              label={labels.quantity}
            />
          ) : null
        }
      />

      {deliveryEstimate ? (
        <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-[#6B645C]">
          <Truck className="h-3.5 w-3.5" />
          {deliveryEstimate}
        </p>
      ) : null}

      <OrderSubmit
        label={orderForm.submit_text}
        total={formatMoney(total)}
        pending={mutation.isPending}
        note={orderForm.note || t("no_account_note")}
        height={skin.height}
        fontSize={skin.fontSize}
        labels={{ cod: codLabel, noAccount: t("no_account") }}
      />
    </form>
  );
}