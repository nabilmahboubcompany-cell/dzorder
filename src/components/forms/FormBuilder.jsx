import { useMemo, useState } from "react";
import { Monitor, Plus, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import Segmented from "@/components/orders/builder/Segmented";
import FieldRow from "@/components/orders/builder/FieldRow";
import FormPreview from "@/components/forms/FormPreview";
import { MAX_FIELDS, customFields, orderFormPayload, resolveOrderForm } from "@/lib/order-form";

const TABS = [
  { value: "content", label: "المحتوى" },
  { value: "fields", label: "الخانات" },
  { value: "settings", label: "الاستقبال" },
];

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function TextBlock({ label, value, onChange, maxLength, hint, rows }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[12px] font-medium text-foreground">{label}</Label>
      {rows ? (
        <Textarea
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={maxLength}
          className="text-[12.5px]"
        />
      ) : (
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={maxLength}
          className="h-9 text-[12.5px]"
        />
      )}
      {hint ? <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

// The forms builder: one definition, live preview, phone/desktop switch, field
// ordering, per-field advanced controls and the reception settings that govern
// spam, duplicates and quantity limits.
export default function FormBuilder({ definition, onDefinition, settings = {}, onSettings, store }) {
  const form = useMemo(() => resolveOrderForm(definition), [definition]);
  const [tab, setTab] = useState("fields");
  const [activeId, setActiveId] = useState("");
  const [pickTick, setPickTick] = useState(0);
  const [device, setDevice] = useState("phone");

  const custom = customFields(form);
  const patch = (next) => onDefinition(orderFormPayload({ ...form, ...next }));
  const patchField = (id, changes) =>
    patch({ fields: form.fields.map((field) => (field.id === id ? { ...field, ...changes } : field)) });
  const setSetting = (key, value) => onSettings({ ...settings, [key]: value });

  const move = (index, direction) => {
    const fields = [...form.fields];
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    [fields[index], fields[target]] = [fields[target], fields[index]];
    patch({ fields });
  };

  const addField = () => {
    if (custom.length >= MAX_FIELDS) return;
    const id = newId();
    setActiveId(id);
    setPickTick((value) => value + 1);
    patch({
      fields: [
        ...form.fields,
        {
          id,
          key: `cf_${id}`,
          type: "text",
          label: "خانة جديدة",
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
    const id = newId();
    const index = form.fields.findIndex((item) => item.id === field.id);
    const fields = [...form.fields];
    fields.splice(index + 1, 0, { ...field, id, key: `cf_${id}`, label: `${field.label} (نسخة)` });
    setActiveId(id);
    patch({ fields });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="min-w-0 space-y-3">
        <Segmented value={tab} options={TABS} onChange={setTab} />

        {tab === "content" ? (
          <div className="space-y-3 rounded-lg border border-border bg-card p-3.5">
            <TextBlock label="عنوان النموذج" value={form.title} onChange={(value) => patch({ title: value })} maxLength={80} />
            <TextBlock
              label="سطر تحت العنوان"
              value={form.subtitle}
              onChange={(value) => patch({ subtitle: value })}
              maxLength={200}
            />
            <TextBlock
              label="نص زر الإرسال"
              value={form.submit_text}
              onChange={(value) => patch({ submit_text: value })}
              maxLength={40}
            />
            <TextBlock
              label="ملاحظة أسفل الزر"
              value={form.note}
              onChange={(value) => patch({ note: value })}
              maxLength={200}
              rows={2}
            />
            <TextBlock
              label="رسالة النجاح / صفحة الشكر"
              value={form.success_message}
              onChange={(value) => patch({ success_message: value })}
              maxLength={200}
              rows={2}
              hint="تظهر للزبون بعد الإرسال، وفي صفحة الشكر العامة /f/{slug}."
            />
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
                  active={activeId === field.id}
                  tick={pickTick}
                  onSelect={() => setActiveId(field.id)}
                  onChange={(changes) => patchField(field.id, changes)}
                  onMove={move}
                  onDuplicate={() => duplicate(field)}
                  onDelete={() => patch({ fields: form.fields.filter((item) => item.id !== field.id) })}
                />
              ))}
            </div>

            <p className="rounded-md border border-dashed border-line-strong bg-paper-2/60 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              الخانات الأساسية (الاسم، الهاتف، الولاية، العنوان) لا تُحذف لأن الطلب يحتاجها، ويمكن إعادة تسميتها فقط.
            </p>
          </div>
        ) : null}

        {tab === "settings" ? (
          <div className="space-y-3 rounded-lg border border-border bg-card p-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-[12px]">نافذة كشف التكرار (أيام)</Label>
                <Input
                  type="number"
                  min={0}
                  max={60}
                  value={settings.dedupe_days ?? 7}
                  onChange={(event) => setSetting("dedupe_days", Number(event.target.value) || 0)}
                  className="h-9 text-[12.5px]"
                />
                <p className="text-[11px] text-muted-foreground">نفس الهاتف ونفس المنتج داخل هذه المدة يُوسم «مكرر».</p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px]">أقل زمن ملء (ميلي ثانية)</Label>
                <Input
                  type="number"
                  min={0}
                  max={20000}
                  step={500}
                  value={settings.min_fill_ms ?? 3000}
                  onChange={(event) => setSetting("min_fill_ms", Number(event.target.value) || 0)}
                  className="h-9 text-[12.5px]"
                />
                <p className="text-[11px] text-muted-foreground">أسرع من ذلك يُحفظ الطلب معلّقاً (held).</p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px]">أدنى كمية</Label>
                <Input
                  type="number"
                  min={0}
                  max={50}
                  value={settings.min_quantity ?? 0}
                  onChange={(event) => setSetting("min_quantity", Number(event.target.value) || 0)}
                  className="h-9 text-[12.5px]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px]">أقصى كمية</Label>
                <Input
                  type="number"
                  min={0}
                  max={50}
                  value={settings.max_quantity ?? 0}
                  onChange={(event) => setSetting("max_quantity", Number(event.target.value) || 0)}
                  className="h-9 text-[12.5px]"
                />
              </div>
            </div>

            {[
              { key: "honeypot", title: "حقل مصيدة مخفي", hint: "يمنع البوتات التي تملأ كل الخانات" },
              { key: "summary", title: "ملخص الطلب فوق زر التأكيد", hint: "يعرض الإجابات والحقول المحسوبة قبل الإرسال" },
              { key: "duplicate_block", title: "وسم الطلب المكرر تلقائياً", hint: "يربط الطلب الجديد بالطلب الأصلي" },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-3 rounded-lg bg-paper-2 px-3 py-2.5">
                <div>
                  <p className="text-[12.5px] font-medium text-foreground">{item.title}</p>
                  <p className="text-[11px] text-muted-foreground">{item.hint}</p>
                </div>
                <Switch
                  checked={settings[item.key] !== false}
                  onCheckedChange={(value) => setSetting(item.key, value)}
                />
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div className="space-y-2 lg:sticky lg:top-4">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-foreground">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
            معاينة مباشرة
          </p>
          <div className="inline-flex rounded-md border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setDevice("phone")}
              className={`grid h-7 w-7 place-items-center rounded ${device === "phone" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              aria-label="هاتف"
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDevice("desktop")}
              className={`grid h-7 w-7 place-items-center rounded ${device === "desktop" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              aria-label="حاسوب"
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <FormPreview form={form} device={device} store={store} />
      </div>
    </div>
  );
}