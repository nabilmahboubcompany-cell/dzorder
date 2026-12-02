import { useMemo, useState } from "react";
import { Plus, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Segmented from "@/components/orders/builder/Segmented";
import FieldRow from "@/components/orders/builder/FieldRow";
import StepsEditor from "@/components/orders/builder/StepsEditor";
import StyleControls from "@/components/orders/builder/StyleControls";
import OrderFormPreview from "@/components/orders/preview/OrderFormPreview";
import { MAX_FIELDS, customFields, orderFormPayload, resolveOrderForm } from "@/lib/order-form";
import { resolveStoreTheme } from "@/lib/storefront-theme";

const TABS = [
  { value: "content", label: "المحتوى" },
  { value: "fields", label: "الخانات" },
  { value: "style", label: "الشكل" },
];

function TextBlock({ label, value, onChange, maxLength, hint, placeholder, rows }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[12px] font-medium text-foreground">{label}</Label>
      {rows ? (
        <Textarea
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={maxLength}
          placeholder={placeholder}
          className="text-[12.5px]"
        />
      ) : (
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={maxLength}
          placeholder={placeholder}
          className="h-9 text-[12.5px]"
        />
      )}
      {hint ? <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export default function OrderFormBuilder({ orderForm, onChange, store }) {
  const form = useMemo(() => resolveOrderForm(orderForm), [orderForm]);
  const [tab, setTab] = useState("content");
  const [activeId, setActiveId] = useState("");
  const [pickTick, setPickTick] = useState(0);

  const custom = customFields(form);
  const storeColor = useMemo(() => resolveStoreTheme(store || {}).primary, [store]);

  const patch = (next) => onChange(orderFormPayload({ ...form, ...next }));
  const patchField = (id, changes) =>
    patch({ fields: form.fields.map((field) => (field.id === id ? { ...field, ...changes } : field)) });

  const move = (index, direction) => {
    const fields = [...form.fields];
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    [fields[index], fields[target]] = [fields[target], fields[index]];
    patch({ fields });
  };

  const addField = () => {
    if (custom.length >= MAX_FIELDS) return;
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    setActiveId(id);
    patch({
      fields: [
        ...form.fields,
        {
          id,
          key: `cf_${id}`,
          type: "text",
          label: "خانة جديدة",
          placeholder: "",
          description: "",
          enabled: true,
          required: false,
          full: false,
          options: [],
          default_value: "",
        },
      ],
    });
  };

  const duplicate = (field) => {
    if (custom.length >= MAX_FIELDS) return;
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const index = form.fields.findIndex((item) => item.id === field.id);
    const fields = [...form.fields];
    fields.splice(index + 1, 0, { ...field, id, key: `cf_${id}`, label: `${field.label} (نسخة)` });
    setActiveId(id);
    patch({ fields });
  };

  const remove = (id) => patch({ fields: form.fields.filter((field) => field.id !== id) });

  const pick = (id) => {
    setActiveId(id);
    setPickTick((value) => value + 1);
    setTab("fields");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <div className="min-w-0 space-y-3">
        <Segmented value={tab} options={TABS} onChange={setTab} />

        {tab === "content" ? (
          <div className="space-y-3">
            <TextBlock
              label="عنوان الفورم"
              value={form.title}
              onChange={(value) => patch({ title: value })}
              maxLength={80}
            />
            <TextBlock
              label="سطر تحت العنوان"
              value={form.subtitle}
              onChange={(value) => patch({ subtitle: value })}
              maxLength={200}
              hint="اشرح للزبون ماذا سيحدث بعد الإرسال، في سطر واحد."
            />
            <TextBlock
              label="نص زر التأكيد"
              value={form.submit_text}
              onChange={(value) => patch({ submit_text: value })}
              maxLength={40}
              hint="مثال: تأكيد الطلب، اطلب الآن، أرسل الطلب"
            />
            <TextBlock
              label="ملاحظة أسفل الزر"
              value={form.note}
              onChange={(value) => patch({ note: value })}
              maxLength={200}
              rows={2}
              hint="سطر طمأنة يظهر تحت الزر: الدفع عند الاستلام، الاتصال قبل الإرسال…"
            />
            <StepsEditor form={form} patch={patch} />
          </div>
        ) : null}

        {tab === "fields" ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11.5px] text-muted-foreground">
                <span className="num font-semibold text-foreground">{form.fields.length}</span> خانة · إضافية{" "}
                <span className="num">{custom.length}</span> من {MAX_FIELDS}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addField}
                disabled={custom.length >= MAX_FIELDS}
                className="h-8 gap-1.5 text-[11.5px]"
              >
                <Plus className="h-3.5 w-3.5" /> إضافة خانة
              </Button>
            </div>

            <div className="space-y-1.5">
              {form.fields.map((field, index) => (
                <FieldRow
                  key={field.id}
                  field={field}
                  index={index}
                  total={form.fields.length}
                  fields={form.fields}
                  steps={form.steps}
                  active={activeId === field.id}
                  tick={pickTick}
                  onSelect={() => setActiveId(field.id)}
                  onChange={(changes) => patchField(field.id, changes)}
                  onMove={move}
                  onDuplicate={() => duplicate(field)}
                  onDelete={() => remove(field.id)}
                />
              ))}
            </div>

            <p className="rounded-md border border-dashed border-line-strong bg-paper-2/60 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              لك حرية كاملة: عدّل العنوان والنص التوضيحي، أطفئ أي خانة (بما فيها الولاية والبلدية والعنوان)، اجعلها
              إلزامية أو اختيارية، وبدّل ترتيبها. يبقى الاسم والهاتف فقط لأن الطلب لا يُسجَّل بدونهما.
            </p>
          </div>
        ) : null}

        {tab === "style" ? <StyleControls form={form} patch={patch} storeColor={storeColor} /> : null}
      </div>

      <div className="lg:sticky lg:top-4">
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
            <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-foreground">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
              معاينة مباشرة
            </p>
            <span className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground">
              <Smartphone className="h-3 w-3" /> الهاتف
            </span>
          </div>

          <div className="bg-paper-2 p-3">
            <div className="mx-auto w-full max-w-[320px] overflow-hidden rounded-[26px] border-[6px] border-rail bg-white shadow-lift">
              <div className="max-h-[560px] overflow-y-auto scrollbar-thin">
                <OrderFormPreview form={form} store={store} activeId={activeId} onPick={pick} />
              </div>
            </div>
            <p className="mt-2 text-center text-[10.5px] leading-relaxed text-muted-foreground">
              اضغط على أي خانة في المعاينة لتعديلها
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}