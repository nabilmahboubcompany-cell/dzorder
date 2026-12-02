import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import CustomOrderFields from "@/components/shop/CustomOrderFields";
import { FIELD_BASE, FIELD_HEIGHT, orderFormTheme } from "@/components/shop/order/theme";
import { customFields, summaryLines } from "@/lib/order-form";
import { cn } from "@/lib/utils";

const SYSTEM_PLACEHOLDER = {
  full_name: "الاسم الكامل",
  phone: "0555000000",
  secondary_phone: "رقم ثانوي",
  wilaya_code: "اختر الولاية",
  municipality: "البلدية",
  address: "الحي، الشارع، رقم المنزل",
  notes: "ملاحظة للبائع",
};

// Live preview of a form from the builder. Works for every form type: the
// system order columns are drawn as simple placeholders, everything else is the
// real field renderer, so conditional fields and computed values behave exactly
// as they will on the public page.
export default function FormPreview({ form, device = "phone", store = {} }) {
  const skin = useMemo(() => orderFormTheme(store, form), [store, form]);
  const [values, setValues] = useState({});

  const custom = customFields(form);
  const context = { quantity: 1, price: 0, delivery: Number(store?.default_delivery_fee) || 0 };
  const lines = summaryLines(form, values, context);
  const systemFields = form.fields.filter((field) => field.system && field.enabled);

  const body = (
    <div style={skin.style} className="bg-white p-4">
      <h2 className="font-display text-[19px] font-extrabold leading-tight text-[#1E1B18]">{form.title}</h2>
      {form.subtitle ? <p className="mt-1 text-[11.5px] leading-relaxed text-[#6B645C]">{form.subtitle}</p> : null}

      {systemFields.length ? (
        <div className="mt-4 grid gap-2.5">
          {systemFields.map((field) =>
            field.key === "notes" || field.type === "textarea" ? (
              <Textarea
                key={field.key}
                rows={2}
                disabled
                placeholder={field.placeholder || SYSTEM_PLACEHOLDER[field.key]}
                className={cn(FIELD_BASE, "min-h-[64px] px-3 py-2 text-[12px]")}
              />
            ) : (
              <Input
                key={field.key}
                disabled
                placeholder={field.placeholder || SYSTEM_PLACEHOLDER[field.key] || field.label}
                className={cn(FIELD_BASE, FIELD_HEIGHT, "px-3 text-[12px]")}
              />
            ),
          )}
        </div>
      ) : null}

      {custom.length ? (
        <div className="mt-4">
          <CustomOrderFields
            compact
            fields={custom}
            values={values}
            onChange={(key, value) => setValues((prev) => ({ ...prev, [key]: value }))}
            requiredMark={form.required_mark}
            spacing={form.spacing}
            context={context}
          />
        </div>
      ) : (
        <p className="mt-4 rounded-[10px] border border-dashed border-[#E7E1D9] px-3 py-3 text-center text-[11px] text-[#6B645C]">
          لا توجد خانات إضافية بعد.
        </p>
      )}

      {lines.length ? (
        <div className="mt-4 rounded-[10px] border border-[#E7E1D9] bg-[#FBF9F6] p-3">
          <p className="text-[11px] font-semibold text-[#1E1B18]">ملخص الطلب</p>
          <ul className="mt-1.5 space-y-1">
            {lines.map((line) => (
              <li key={line.label} className="flex items-center justify-between gap-2 text-[11px] text-[#6B645C]">
                <span>{line.label}</span>
                <span className="font-medium text-[#1E1B18]">{line.value}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <button
        type="button"
        className="mt-4 flex w-full items-center justify-center rounded-[var(--of-btn-radius,12px)] px-4 text-[13px] font-extrabold text-[var(--of-on-accent)]"
        style={{ backgroundColor: "var(--of-accent)", height: skin.height }}
      >
        {form.submit_text}
      </button>
      {form.note ? <p className="mt-2 text-center text-[10.5px] leading-relaxed text-[#6B645C]">{form.note}</p> : null}
    </div>
  );

  if (device === "desktop") {
    return (
      <div className="overflow-hidden rounded-lg border border-border bg-paper-2 p-3">
        <div className="mx-auto w-full max-w-[560px] overflow-hidden rounded-lg border border-border bg-white shadow-sm">
          {body}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-paper-2 p-3">
      <div className="mx-auto w-full max-w-[320px] overflow-hidden rounded-[26px] border-[6px] border-rail bg-white shadow-lift">
        <div className="max-h-[520px] overflow-y-auto scrollbar-thin">{body}</div>
      </div>
    </div>
  );
}