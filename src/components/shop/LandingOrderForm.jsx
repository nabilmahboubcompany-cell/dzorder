import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Banknote, MapPin, Phone, ShieldCheck, Truck, User } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { applyPublicUpsell, placePublicOrder } from "@/lib/public-fns";
import { getDeviceId } from "@/lib/device";
import { formatMoney } from "@/lib/constants";
import { tierPrice } from "@/lib/pricing";
import { isValidDzPhone } from "@/lib/phone";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CouponField from "@/components/shop/CouponField";
import LandingUpsell from "@/components/shop/LandingUpsell";
import CustomOrderFields from "@/components/shop/CustomOrderFields";
import OrderField from "@/components/shop/order/OrderField";
import OrderSection from "@/components/shop/order/OrderSection";
import OrderSummary from "@/components/shop/order/OrderSummary";
import OrderSubmit from "@/components/shop/order/OrderSubmit";
import PaymentCard from "@/components/shop/order/PaymentCard";
import QuantityStepper from "@/components/shop/order/QuantityStepper";
import FormStepsBar from "@/components/shop/order/FormStepsBar";
import { FIELD_BASE, FIELD_HEIGHT, orderFormTheme } from "@/components/shop/order/theme";
import {
  customFields,
  fieldStep,
  resolveOrderForm,
  summaryLines,
  validateAnswers,
  validateStepAnswers,
} from "@/lib/order-form";
import { clearFormDraft, readFormDraft, writeFormDraft } from "@/lib/form-draft";
import { cn } from "@/lib/utils";

const COD = { value: "cod", label: "الدفع عند الاستلام" };
const CONTACT_KEYS = ["full_name", "phone", "secondary_phone"];
const DELIVERY_KEYS = ["wilaya_code", "municipality", "address"];

const EMPTY_VALUES = {
  full_name: "",
  phone: "",
  secondary_phone: "",
  wilaya_code: "",
  municipality: "",
  address: "",
  notes: "",
};

export default function LandingOrderForm({
  store,
  product,
  orderForm,
  formSettings = {},
  landingSlug,
  bump = null,
  upsell = null,
  downsell = null,
  funnel = null,
  onPlaced = null,
}) {
  const navigate = useNavigate();
  const [placed, setPlaced] = useState(null);
  const [stage, setStage] = useState("form");
  const [values, setValues] = useState(EMPTY_VALUES);
  const [customValues, setCustomValues] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [withBump, setWithBump] = useState(false);
  const [deliveryType, setDeliveryType] = useState("home");
  const [officeName, setOfficeName] = useState("");
  const [step, setStep] = useState(0);
  const form = resolveOrderForm(orderForm);
  const skin = useMemo(() => orderFormTheme(store, form), [store, form]);
  const multiStep = form.steps_enabled === true && form.steps.length >= 2;
  const lastStep = multiStep ? form.steps.length - 1 : 0;
  const stepOf = (field) => (multiStep ? fieldStep(field, lastStep) : 0);

  const [coupon, setCoupon] = useState(null);
  const [phoneError, setPhoneError] = useState("");
  const [contactHint, setContactHint] = useState("");
  const startedAt = useRef(Date.now());
  const draftReady = useRef(false);
  // منع الإرسال المزدوج: معرّف جلسة واحد لكل تحميل للصفحة.
  const sessionToken = useRef(
    typeof window === "undefined" ? "" : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`,
  );

  const { data: wilayas = [] } = useQuery({
    queryKey: ["wilayas"],
    queryFn: async () => (await base44.entities.Wilaya.list({ sort: "code", limit: 100 })).items ?? [],
    staleTime: Infinity,
  });

  // البلديات حسب الولاية المختارة — قائمة منسدلة في فورم صفحة الهبوط.
  const { data: municipalities = [] } = useQuery({
    queryKey: ["municipalities", values.wilaya_code],
    queryFn: async () =>
      (await base44.entities.Municipality.filter({ wilaya_code: values.wilaya_code }, { sort: "name_ar", limit: 200 })).items ?? [],
    enabled: Boolean(values.wilaya_code),
    staleTime: Infinity,
  });

  const fields = form.fields.filter((field) => field.enabled && field.system);
  const contactFields = fields.filter((field) => CONTACT_KEYS.includes(field.key));
  const deliveryFields = fields.filter((field) => DELIVERY_KEYS.includes(field.key));
  const noteFields = fields.filter(
    (field) => !CONTACT_KEYS.includes(field.key) && !DELIVERY_KEYS.includes(field.key),
  );
  const answerFields = customFields(form);
  const answers = answerFields.map((field) => ({
    key: field.key,
    value: customValues[field.key] ?? field.default_value ?? "",
  }));
  const fieldsAt = (index) => answerFields.filter((field) => stepOf(field) === index);
  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  // استعادة المسودة المحفوظة محلياً عند العودة للصفحة.
  useEffect(() => {
    const draft = readFormDraft(store.slug, product.id);
    if (draft) {
      if (draft.values) setValues((prev) => ({ ...prev, ...draft.values }));
      if (draft.customValues) setCustomValues(draft.customValues);
      if (draft.quantity) setQuantity(Number(draft.quantity) || 1);
      setWithBump(draft.withBump === true);
      if (draft.deliveryType === "office") setDeliveryType("office");
      if (draft.officeName) setOfficeName(draft.officeName);
      if (multiStep && draft.step != null) setStep(Math.min(lastStep, Math.max(0, Number(draft.step) || 0)));
    }
    draftReady.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!draftReady.current) return;
    writeFormDraft(store.slug, product.id, {
      values,
      customValues,
      quantity,
      withBump,
      deliveryType,
      officeName,
      step,
    });
  }, [values, customValues, quantity, withBump, deliveryType, officeName, step, store.slug, product.id]);

  const settingsMax = Number(formSettings.max_quantity) || 0;
  const maxQuantity =
    product.inventory_tracked === false
      ? settingsMax || 50
      : Math.min(settingsMax || 50, 50, Math.max(1, Number(product.stock_quantity) || 50));
  const unitPrice = tierPrice(product.price, product.quantity_prices, quantity);
  const wilaya = wilayas.find((item) => item.code === values.wilaya_code);
  const freeThreshold = Number(store.free_delivery_threshold) || 0;
  const bumpPrice = bump ? Number(bump.price) || 0 : 0;
  const subtotal = unitPrice * quantity + (withBump ? bumpPrice : 0);
  const freeDelivery = freeThreshold > 0 && subtotal >= freeThreshold;
  const homeFee = wilaya?.delivery_fee_default ?? store.default_delivery_fee ?? 500;
  // توصيل المكتب: سعر الولاية الخاص إن وُجد، وإلا سعر المنزل.
  const officeFee =
    Number(wilaya?.delivery_fee_office) > 0 ? Number(wilaya.delivery_fee_office) : homeFee;
  const deliveryFee = freeDelivery ? 0 : deliveryType === "office" ? officeFee : homeFee;
  const total = Math.max(0, subtotal - (coupon?.discount || 0) + deliveryFee);
  const deliveryEstimate = wilaya?.delivery_days
    ? `التوصيل إلى ${wilaya.name_ar} خلال ${wilaya.delivery_days} أيام`
    : "";
  const summary = summaryLines(form, customValues, { quantity, price: unitPrice, delivery: deliveryFee });

  const mutation = useMutation({
    mutationFn: (payload) => placePublicOrder({ data: payload }),
    onSuccess: (result) => {
      clearFormDraft(store.slug, product.id);
      if (result?.payment_url) {
        window.location.href = result.payment_url;
        return;
      }
      // مسار التحويل: الخطوة التالية يحددها المسار نفسه.
      if (onPlaced) {
        onPlaced(result);
        return;
      }
      // عرض ما بعد الطلب يظهر أولاً، ثم يُنتقل إلى صفحة التأكيد.
      if ((upsell || downsell) && result?.tracking_token) {
        setPlaced(result);
        setStage(upsell ? "upsell" : "downsell");
        return;
      }
      navigate({ to: "/order-confirmation/$token", params: { token: result.tracking_token } });
    },
    onError: (error) => toast.error(error?.message || "تعذر إرسال الطلب، حاول مرة أخرى"),
  });

  const goToConfirmation = () =>
    navigate({ to: "/order-confirmation/$token", params: { token: placed?.tracking_token } });

  const extraMutation = useMutation({
    mutationFn: ({ token, kind }) => applyPublicUpsell({ data: { token, kind } }),
    onSuccess: () => goToConfirmation(),
    onError: (error) => {
      toast.error(error?.message || "تعذر إضافة العرض، لكن طلبك محفوظ");
      goToConfirmation();
    },
  });

  const skipUpsell = () => {
    if (downsell) setStage("downsell");
    else goToConfirmation();
  };

  const stepError = (index) => {
    if (index === 0) {
      const missing = contactFields.find((field) => field.required && !String(values[field.key] || "").trim());
      if (missing) return `أكمل خانة «${missing.label}»`;
      if (!isValidDzPhone(values.phone)) return "رقم الهاتف غير صحيح، مثال: 0551234567";
    }
    if (index === 1) {
      const missing = deliveryFields.find((field) => field.required && !String(values[field.key] || "").trim());
      if (missing) return `أكمل خانة «${missing.label}»`;
      if (deliveryType === "office" && !officeName.trim()) return "اكتب اسم مكتب التوصيل";
    }
    const checked = validateStepAnswers(form, customValues, index, lastStep);
    return checked.ok ? "" : checked.error;
  };

  const goNext = () => {
    const error = stepError(step);
    if (error) {
      toast.error(error);
      return;
    }
    setStep((current) => Math.min(lastStep, current + 1));
  };

  const submit = (event) => {
    event.preventDefault();
    const missing = fields.find((field) => field.required && !String(values[field.key] || "").trim());
    if (missing) {
      toast.error(`أكمل خانة «${missing.label}»`);
      return;
    }
    if (!isValidDzPhone(values.phone)) {
      setPhoneError("رقم الهاتف غير صحيح، مثال: 0551234567");
      return;
    }
    if (deliveryType === "office" && !officeName.trim()) {
      toast.error("اكتب اسم مكتب التوصيل");
      return;
    }
    const minQty = Number(formSettings.min_quantity) || 0;
    const maxQty = Number(formSettings.max_quantity) || 0;
    if (minQty && quantity < minQty) {
      toast.error(`الحد الأدنى للكمية هو ${minQty}`);
      return;
    }
    if (maxQty && quantity > maxQty) {
      toast.error(`الحد الأقصى للكمية هو ${maxQty}`);
      return;
    }
    const checked = validateAnswers(form, answers);
    if (!checked.ok) {
      toast.error(checked.error);
      return;
    }
    setPhoneError("");
    const params = new URLSearchParams(window.location.search);
    mutation.mutate({
      slug: store.slug,
      items: [{ product_id: product.id, variant_id: null, quantity }],
      full_name: values.full_name.trim(),
      phone: values.phone.trim(),
      secondary_phone: values.secondary_phone.trim() || null,
      wilaya_code: values.wilaya_code || null,
      municipality: values.municipality.trim() || null,
      address: values.address.trim() || null,
      delivery_type: deliveryType,
      office_name: deliveryType === "office" ? officeName.trim() : null,
      payment_method: COD.value,
      notes: values.notes.trim() || null,
      custom_answers: checked.answers,
      landing_slug: landingSlug || null,
      coupon_code: coupon?.code || null,
      bump: withBump ? true : undefined,
      bump_id: withBump && bump?.id ? bump.id : null,
      funnel: funnel || null,
      origin: window.location.origin,
      contact_hint: contactHint,
      elapsed_ms: Date.now() - startedAt.current,
      session_token: sessionToken.current,
      device_token: getDeviceId(),
      referrer: document.referrer || "",
      utm_source: params.get("utm_source") || "",
      utm_medium: params.get("utm_medium") || "",
      utm_campaign: params.get("utm_campaign") || "",
      utm_content: params.get("utm_content") || "",
      utm_term: params.get("utm_term") || "",
    });
  };

  const renderField = (field) => {
    const full = field.full || field.key === "address";
    const label = field.label;
    const required = !!field.required;

    if (field.key === "wilaya_code") {
      return (
        <OrderField key={field.key} label={label} required={required} icon={<MapPin className="h-4 w-4" />}>
          <Select
            value={values.wilaya_code}
            onValueChange={(value) => {
              set("wilaya_code", value);
              set("municipality", "");
            }}
          >
            <SelectTrigger className={cn(FIELD_BASE, FIELD_HEIGHT, "justify-between ps-11 pe-4 text-start")}>
              <SelectValue placeholder="اختر الولاية" />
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
      );
    }

    if (field.key === "municipality") {
      return (
        <OrderField key={field.key} label={label} required={required} icon={<MapPin className="h-4 w-4" />}>
          {municipalities.length ? (
            <Select
              value={values.municipality}
              onValueChange={(value) => set("municipality", value)}
              disabled={!values.wilaya_code}
            >
              <SelectTrigger className={cn(FIELD_BASE, FIELD_HEIGHT, "justify-between ps-11 pe-4 text-start")}>
                <SelectValue placeholder={values.wilaya_code ? "اختر البلدية" : "اختر الولاية أولاً"} />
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
              value={values.municipality}
              onChange={(event) => set("municipality", event.target.value)}
              maxLength={80}
              className={cn(FIELD_BASE, FIELD_HEIGHT, "ps-11 pe-4")}
            />
          )}
        </OrderField>
      );
    }

    if (field.key === "notes" || field.type === "textarea") {
      return (
        <OrderField key={field.key} label={label} required={required} full>
          <Textarea
            rows={2}
            maxLength={400}
            value={values[field.key]}
            onChange={(event) => set(field.key, event.target.value)}
            placeholder={field.placeholder || "اللون المفضل، وقت الاتصال، أي تفاصيل أخرى"}
            className={cn(FIELD_BASE, "min-h-[70px] px-4 py-3")}
          />
        </OrderField>
      );
    }

    const isPhone = field.key === "phone" || field.key === "secondary_phone";
    return (
      <OrderField
        key={field.key}
        label={label}
        required={required}
        optional={!required}
        full={full}
        icon={isPhone ? <Phone className="h-4 w-4" /> : field.key === "full_name" ? <User className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
        error={field.key === "phone" ? phoneError : ""}
        valid={isPhone && field.key === "phone" ? !!values.phone && isValidDzPhone(values.phone) : false}
      >
        <Input
          dir={isPhone ? "ltr" : undefined}
          inputMode={isPhone ? "tel" : undefined}
          autoComplete={field.key === "full_name" ? "name" : isPhone ? "tel" : field.key === "address" ? "address-line1" : undefined}
          maxLength={field.key === "address" ? 300 : 80}
          placeholder={field.placeholder || (isPhone ? "0555000000" : "")}
          value={values[field.key]}
          onChange={(event) => {
            set(field.key, event.target.value);
            if (field.key === "phone" && phoneError) setPhoneError("");
          }}
          onBlur={() => {
            if (field.key === "phone" && values.phone.trim() && !isValidDzPhone(values.phone)) {
              setPhoneError("رقم الهاتف غير صحيح، مثال: 0551234567");
            }
          }}
          aria-invalid={field.key === "phone" && !!phoneError}
          className={cn(FIELD_BASE, FIELD_HEIGHT, "ps-11 pe-4", isPhone && "text-start")}
        />
      </OrderField>
    );
  };

  const customFieldsBlock = (index) => {
    const list = fieldsAt(index);
    if (!list.length) return null;
    return (
      <div className="mt-5">
        <CustomOrderFields
          fields={list}
          values={Object.fromEntries(
            list.map((field) => [field.key, customValues[field.key] ?? field.default_value ?? ""]),
          )}
          onChange={(key, value) => setCustomValues((prev) => ({ ...prev, [key]: value }))}
          requiredMark={form.required_mark}
          spacing={form.spacing}
        />
      </div>
    );
  };

  if (placed && stage === "upsell" && upsell) {
    return (
      <LandingUpsell
        upsell={upsell}
        kind="upsell"
        timerSeconds={upsell.timer_seconds}
        orderNumber={placed.order_number}
        onAccept={() => extraMutation.mutate({ token: placed.tracking_token, kind: "upsell" })}
        onSkip={skipUpsell}
        pending={extraMutation.isPending}
      />
    );
  }

  if (placed && stage === "downsell" && downsell) {
    return (
      <LandingUpsell
        upsell={downsell}
        kind="downsell"
        timerSeconds={downsell.timer_seconds}
        orderNumber={placed.order_number}
        onAccept={() => extraMutation.mutate({ token: placed.tracking_token, kind: "downsell" })}
        onSkip={goToConfirmation}
        pending={extraMutation.isPending}
      />
    );
  }

  const contactSection = contactFields.length ? (
    <OrderSection step={1} title={multiStep ? form.steps[0]?.title : "معلومات التواصل"} className={multiStep ? "mt-4" : "mt-6"}>
      <div className="grid gap-4 sm:grid-cols-2">{contactFields.map(renderField)}</div>
    </OrderSection>
  ) : null;

  const deliverySection = deliveryFields.length ? (
    <OrderSection
      step={multiStep ? 2 : 2}
      title={multiStep ? form.steps[1]?.title || "عنوان التوصيل" : "عنوان التوصيل"}
      className={multiStep ? "mt-4" : "mt-7"}
    >
      <div className="grid gap-4 sm:grid-cols-2">{deliveryFields.map(renderField)}</div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {[
          { value: "home", label: "توصيل إلى المنزل", fee: homeFee },
          { value: "office", label: "توصيل إلى المكتب", fee: officeFee },
        ].map((option) => {
          const active = deliveryType === option.value;
          return (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-2 rounded-[12px] border-[1.5px] px-3 py-2.5 text-[12.5px] transition",
                active
                  ? "border-[var(--of-accent)] bg-[var(--of-accent-soft)] text-[#1E1B18]"
                  : "border-[#E7E1D9] bg-white text-[#6B645C] hover:border-[#D8D0C6]",
              )}
            >
              <input
                type="radio"
                name="delivery_type"
                className="sr-only"
                checked={active}
                onChange={() => setDeliveryType(option.value)}
              />
              <span className="font-medium">{option.label}</span>
              <span className="num font-semibold">{formatMoney(option.fee)}</span>
            </label>
          );
        })}
      </div>
      {deliveryType === "office" ? (
        <Input
          value={officeName}
          onChange={(event) => setOfficeName(event.target.value)}
          maxLength={120}
          placeholder="اسم مكتب التوصيل"
          className={cn(FIELD_BASE, FIELD_HEIGHT, "mt-3 px-4")}
        />
      ) : null}
      {deliveryEstimate ? (
        <p className="mt-3 flex items-center gap-1.5 rounded-[12px] bg-[#FBF9F6] px-3 py-2 text-[11.5px] text-[#6B645C]">
          <Truck className="h-3.5 w-3.5" />
          {deliveryEstimate}
        </p>
      ) : null}
    </OrderSection>
  ) : null;

  const detailsSection = (
    <OrderSection
      step={multiStep ? form.steps.length : 3}
      title={multiStep ? form.steps[lastStep]?.title : "تفاصيل إضافية"}
      className={multiStep ? "mt-4" : "mt-7"}
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <span className="text-[13.5px] font-semibold text-[#1E1B18]">طريقة الدفع</span>
          <PaymentCard label={COD.label} />
        </div>

        {noteFields.map(renderField)}

        {!multiStep && answerFields.length ? (
          <CustomOrderFields
            fields={answerFields}
            values={Object.fromEntries(
              answerFields.map((field) => [field.key, customValues[field.key] ?? field.default_value ?? ""]),
            )}
            onChange={(key, value) => setCustomValues((prev) => ({ ...prev, [key]: value }))}
            requiredMark={form.required_mark}
            spacing={form.spacing}
          />
        ) : null}
      </div>
    </OrderSection>
  );

  const checkoutBlock = (
    <>
      <div className="mt-6">
        <CouponField storeSlug={store.slug} subtotal={subtotal} applied={coupon} onChange={setCoupon} />
      </div>

      {bump && bumpPrice > 0 ? (
        <label
          className={cn(
            "mt-3 flex cursor-pointer items-start gap-3 rounded-[16px] border p-3.5 transition-colors",
            withBump ? "border-[var(--of-accent)] bg-[var(--of-accent-soft)]" : "border-[#E7E1D9] bg-white",
          )}
        >
          <input
            type="checkbox"
            checked={withBump}
            onChange={(event) => setWithBump(event.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-[var(--of-accent)]"
          />
          {bump.image ? <img src={bump.image} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" /> : null}
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold leading-snug text-[#1E1B18]">
              {bump.title || `أضف ${bump.name}`}
            </span>
            <span className="mt-0.5 block text-[12px] text-[#6B645C]">
              {bump.name} — <b className="num">{formatMoney(bumpPrice)}</b>
            </span>
          </span>
        </label>
      ) : null}

      <OrderSummary
        extra={withBump && bump ? [{ label: bump.name, value: formatMoney(bumpPrice) }] : []}
        image={product.images?.[0]}
        name={product.name}
        variant=""
        quantity={quantity}
        unitPrice={unitPrice}
        deliveryFee={deliveryFee}
        freeDelivery={freeDelivery}
        coupon={coupon}
        total={total}
        labels={{
          subtotal: "المجموع الفرعي",
          delivery: deliveryType === "office" ? "التوصيل (مكتب)" : "التوصيل",
          discount: "الخصم",
          total: "الإجمالي",
          free: "مجاني",
          quantity: "الكمية",
        }}
        quantityControl={
          form.allow_quantity ? (
            <QuantityStepper value={quantity} onChange={setQuantity} max={maxQuantity} />
          ) : null
        }
      />

      {form.summary_enabled !== false && summary.length ? (
        <div className="mt-4 rounded-[14px] border border-[#E7E1D9] bg-[#FBF9F6] p-3.5">
          <p className="text-[12.5px] font-bold text-[#1E1B18]">ملخص الطلب</p>
          <ul className="mt-2 space-y-1.5">
            {summary.map((line) => (
              <li key={line.label} className="flex items-start justify-between gap-3 text-[12px] text-[#6B645C]">
                <span>{line.label}</span>
                <span className="text-end font-medium text-[#1E1B18]">{line.value}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <OrderSubmit
        label={form.submit_text}
        total={formatMoney(total)}
        pending={mutation.isPending}
        note={form.note}
        height={skin.height}
        fontSize={skin.fontSize}
        labels={{ cod: COD.label, noAccount: "بدون حساب" }}
      />
    </>
  );

  return (
    <form
      id="landing-order"
      onSubmit={submit}
      style={skin.style}
      className="scroll-mt-24 rounded-[22px] border border-[#E7E1D9] bg-white p-5 sm:p-7 lg:shadow-[0_12px_40px_-28px_rgba(30,27,24,0.45)]"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--of-accent-soft)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--of-accent)]">
          <ShieldCheck className="h-4 w-4" />
          بدون حساب
        </span>
        <span className="inline-flex items-center gap-1.5 text-[12px] text-[#6B645C]">
          <Banknote className="h-3.5 w-3.5" />
          {COD.label}
        </span>
      </div>

      <h2 className="mt-3 font-display text-[26px] font-extrabold leading-tight text-[#1E1B18] sm:text-[30px]">
        {form.title}
      </h2>
      {form.subtitle ? <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#6B645C]">{form.subtitle}</p> : null}

      {multiStep ? (
        <FormStepsBar steps={form.steps} current={step} onSelect={(index) => setStep(index)} />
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

      {multiStep ? (
        <>
          {step === 0 ? contactSection : null}
          {step === 1 ? deliverySection : null}
          {step >= 2 && step < lastStep ? detailsSection : null}
          {customFieldsBlock(step)}

          {step < lastStep ? (
            <div className="mt-6 flex items-center gap-2">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep((current) => Math.max(0, current - 1))}
                  className="rounded-full border border-[#E7E1D9] px-5 py-3 text-[13px] font-semibold text-[#6B645C] transition hover:bg-[#FBF9F6]"
                >
                  السابق
                </button>
              ) : null}
              <button
                type="button"
                onClick={goNext}
                className="flex-1 rounded-full bg-[var(--of-accent)] px-5 py-3 text-[14px] font-bold text-white transition-opacity hover:opacity-90"
              >
                التالي
              </button>
            </div>
          ) : (
            <>
              {detailsSection}
              {checkoutBlock}
            </>
          )}
        </>
      ) : (
        <>
          {contactSection}
          {deliverySection}
          {detailsSection}
          {checkoutBlock}
        </>
      )}
    </form>
  );
}