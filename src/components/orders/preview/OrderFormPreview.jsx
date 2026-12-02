import { useState } from "react";
import { Banknote, ChevronDown, MapPin, Phone, ShieldCheck, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import OrderField from "@/components/shop/order/OrderField";
import OrderSection from "@/components/shop/order/OrderSection";
import PaymentCard from "@/components/shop/order/PaymentCard";
import CustomOrderFields from "@/components/shop/CustomOrderFields";
import { FIELD_BASE, FIELD_HEIGHT, orderFormTheme } from "@/components/shop/order/theme";
import { resolveStoreTheme } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// A click target over one field: picking a field in the preview jumps the
// builder to that field's editor.
function Pick({ id, active, onPick, children }) {
  if (!onPick) return children;
  return (
    <div
      onClick={() => onPick(id)}
      className={cn(
        "cursor-pointer rounded-[10px] transition",
        active
          ? "ring-2 ring-[var(--of-accent)] ring-offset-2 ring-offset-white"
          : "hover:ring-1 hover:ring-[var(--of-accent-line)] hover:ring-offset-2 hover:ring-offset-white",
      )}
    >
      {children}
    </div>
  );
}

const SYSTEM_LOOK = {
  full_name: { icon: User, placeholder: "الاسم واللقب" },
  phone: { icon: Phone, placeholder: "0555000000", ltr: true },
  secondary_phone: { icon: Phone, placeholder: "رقم ثانوي", ltr: true },
  municipality: { icon: MapPin, placeholder: "البلدية" },
  address: { icon: MapPin, textarea: true, placeholder: "الحي، الشارع، رقم المنزل" },
  notes: { textarea: true, placeholder: "مثال: اتصل بي بعد الخامسة" },
};

// The order sheet exactly as a customer sees it, drawn from the merchant's own
// form definition and theme. Used live by the builder.
export default function OrderFormPreview({ form, store, activeId, onPick }) {
  const skin = orderFormTheme(store || {}, form);
  const fontStack = resolveStoreTheme(store || {}).fontStack;
  const [answers, setAnswers] = useState({});

  const find = (key) => form.fields.find((field) => field.key === key);
  const visible = (key) => {
    const field = find(key);
    return field && field.enabled ? field : null;
  };

  const custom = form.fields.filter((field) => !field.system);
  const contact = [visible("full_name"), visible("phone"), visible("secondary_phone")].filter(Boolean);
  const delivery = [visible("wilaya_code"), visible("municipality"), visible("address")].filter(Boolean);
  const notes = visible("notes");

  const render = (field) => {
    const look = SYSTEM_LOOK[field.key] || {};
    const Icon = look.icon;
    let control;

    if (field.key === "wilaya_code") {
      control = (
        <div className={cn(FIELD_BASE, FIELD_HEIGHT, "flex items-center justify-between px-4 ps-11 text-[#6B645C]")}>
          <span>اختر الولاية</span>
          <ChevronDown className="h-4 w-4 opacity-60" />
        </div>
      );
    } else if (look.textarea) {
      control = (
        <Textarea
          rows={2}
          placeholder={field.placeholder || look.placeholder}
          className={cn(FIELD_BASE, "min-h-[72px] px-4 py-3", Icon ? "ps-11" : "")}
        />
      );
    } else {
      control = (
        <Input
          dir={look.ltr ? "ltr" : undefined}
          placeholder={field.placeholder || look.placeholder}
          className={cn(FIELD_BASE, FIELD_HEIGHT, "px-4", Icon ? "ps-11" : "", look.ltr ? "text-start" : "")}
        />
      );
    }

    return (
      <Pick key={field.id} id={field.id} active={activeId === field.id} onPick={onPick}>
        <OrderField
          label={field.label}
          required={field.required}
          optional={!field.required}
          optionalLabel="اختياري"
          hint={field.description}
          icon={Icon ? <Icon className="h-4 w-4" /> : null}
        >
          {control}
        </OrderField>
      </Pick>
    );
  };

  return (
    <div style={{ ...skin.style, fontFamily: fontStack }} className="bg-white p-4">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--of-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--of-accent)]">
          <ShieldCheck className="h-3.5 w-3.5" /> بدون حساب
        </span>
        <span className="inline-flex items-center gap-1 text-[10.5px] text-[#6B645C]">
          <Banknote className="h-3 w-3" /> الدفع عند الاستلام
        </span>
      </div>

      <h2 className="mt-2.5 font-display text-[19px] font-extrabold leading-tight text-[#1E1B18]">{form.title}</h2>
      {form.subtitle ? <p className="mt-1 text-[11.5px] leading-relaxed text-[#6B645C]">{form.subtitle}</p> : null}

      {contact.length ? (
        <OrderSection step={1} title="معلومات الاتصال" className="mt-5">
          <div className="space-y-3">{contact.map(render)}</div>
        </OrderSection>
      ) : null}

      {delivery.length ? (
        <OrderSection step={2} title="عنوان التوصيل" className="mt-5">
          <div className="space-y-3">{delivery.map(render)}</div>
        </OrderSection>
      ) : null}

      <OrderSection step={3} title="تفاصيل إضافية" className="mt-5">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <span className="text-[13px] font-semibold text-[#1E1B18]">طريقة الدفع</span>
            <PaymentCard label="الدفع عند الاستلام" hint="تدفع نقداً عند استلام الطلب" />
          </div>

          {custom.length ? (
            <CustomOrderFields
              compact
              fields={custom}
              values={answers}
              onChange={(key, value) => setAnswers((prev) => ({ ...prev, [key]: value }))}
              requiredMark={form.required_mark}
              spacing={form.spacing}
            />
          ) : (
            <p className="rounded-[var(--of-radius,10px)] border border-dashed border-[#E7E1D9] px-3 py-3 text-center text-[11px] leading-relaxed text-[#6B645C]">
              لا توجد خانات إضافية بعد. أضفها من تبويب «الخانات» لتظهر هنا.
            </p>
          )}

          {notes ? render(notes) : null}
        </div>
      </OrderSection>

      <button
        type="button"
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-[var(--of-btn-radius,12px)] px-4 font-extrabold text-[var(--of-on-accent)]"
        style={{
          backgroundColor: "var(--of-accent)",
          height: skin.height,
          fontSize: skin.fontSize,
          boxShadow: "0 10px 24px -10px var(--of-shadow)",
        }}
      >
        {form.submit_text}
      </button>

      {form.note ? (
        <p className="mt-2.5 text-center text-[11px] leading-relaxed text-[#6B645C]">{form.note}</p>
      ) : null}
    </div>
  );
}