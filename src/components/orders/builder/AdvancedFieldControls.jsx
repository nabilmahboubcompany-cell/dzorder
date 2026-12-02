import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VALIDATION_PRESETS, conditionRules } from "@/lib/order-form";
import ConditionRulesEditor from "@/components/orders/builder/ConditionRulesEditor";

const smallLabel = "text-[11px] text-muted-foreground";

function Row({ label, children }) {
  return (
    <div className="space-y-1">
      <Label className={smallLabel}>{label}</Label>
      {children}
    </div>
  );
}

// Per-field advanced settings: default value, length and number limits,
// validation pattern with an Arabic error message, conditional visibility or
// requiredness, and the formula of a display-only computed field.
export default function AdvancedFieldControls({ field, fields = [], onChange, steps = [] }) {
  const others = fields.filter((item) => item.key !== field.key && item.enabled);
  const computed = field.computed || {};
  const isConditional = conditionRules(field.conditional).length > 0;
  const showSteps = Array.isArray(steps) && steps.length >= 2;

  return (
    <div className="space-y-2.5 rounded-md border border-border bg-paper-2/50 p-2.5">
      <Row label="القيمة الافتراضية">
        <Input
          value={field.default_value || ""}
          onChange={(event) => onChange({ default_value: event.target.value })}
          maxLength={120}
          className="h-8 text-[12px]"
          placeholder={field.type === "hidden" ? "قيمة ثابتة تُحفظ مع الطلب" : "تظهر مسبقاً في الخانة"}
        />
      </Row>

      {["text", "textarea", "phone", "email", "number"].includes(field.type) ? (
        <div className="grid grid-cols-2 gap-2">
          <Row label="حد أقصى للطول">
            <Input
              type="number"
              min={0}
              max={500}
              value={field.max_length || 0}
              onChange={(event) => onChange({ max_length: Number(event.target.value) || 0 })}
              className="h-8 text-[12px]"
            />
          </Row>
          {field.type === "number" ? (
            <Row label="أدنى قيمة">
              <Input
                type="number"
                value={field.min_value ?? ""}
                onChange={(event) =>
                  onChange({ min_value: event.target.value === "" ? null : Number(event.target.value) })
                }
                className="h-8 text-[12px]"
              />
            </Row>
          ) : (
            <div />
          )}
          {field.type === "number" ? (
            <Row label="أعلى قيمة">
              <Input
                type="number"
                value={field.max_value ?? ""}
                onChange={(event) =>
                  onChange({ max_value: event.target.value === "" ? null : Number(event.target.value) })
                }
                className="h-8 text-[12px]"
              />
            </Row>
          ) : null}
        </div>
      ) : null}

      <Row label="نمط التحقق">
        <Select
          value={field.pattern || "none"}
          onValueChange={(value) => onChange({ pattern: value === "none" ? "" : value })}
        >
          <SelectTrigger className="h-8 text-[12px]">
            <SelectValue placeholder="بدون تحقق إضافي" />
          </SelectTrigger>
          <SelectContent>
            {VALIDATION_PRESETS.map((preset) => (
              <SelectItem key={preset.value || "none"} value={preset.value || "none"}>
                {preset.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Row>

      {field.pattern === "custom" ? (
        <Row label="النمط المخصص (Regex)">
          <Input
            dir="ltr"
            value={field.pattern_custom || ""}
            onChange={(event) => onChange({ pattern_custom: event.target.value })}
            className="h-8 font-mono text-[11.5px]"
            placeholder="^[0-9]{5}$"
          />
        </Row>
      ) : null}

      <Row label="رسالة الخطأ بالعربية">
        <Input
          value={field.error_message || ""}
          onChange={(event) => onChange({ error_message: event.target.value })}
          maxLength={120}
          className="h-8 text-[12px]"
          placeholder={`الخانة «${field.label}» غير صحيحة`}
        />
      </Row>

      {field.type === "file" ? (
        <div className="grid grid-cols-2 gap-2">
          <Row label="نوع الملف">
            <Select value={field.accept || "any"} onValueChange={(value) => onChange({ accept: value })}>
              <SelectTrigger className="h-8 text-[12px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">أي ملف</SelectItem>
                <SelectItem value="image">صور فقط</SelectItem>
                <SelectItem value="pdf">PDF فقط</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="حد الحجم (MB)">
            <Input
              type="number"
              min={1}
              max={20}
              value={field.max_mb || 5}
              onChange={(event) => onChange({ max_mb: Number(event.target.value) || 5 })}
              className="h-8 text-[12px]"
            />
          </Row>
        </div>
      ) : null}

      {field.type === "computed" ? (
        <div className="space-y-2 rounded-md border border-dashed border-line-strong p-2">
          <Row label="معادلة الحساب (للعرض فقط، لا تُحفظ)">
            <Input
              dir="ltr"
              value={computed.formula || ""}
              onChange={(event) => onChange({ computed: { ...computed, formula: event.target.value } })}
              className="h-8 font-mono text-[11.5px]"
              placeholder="quantity * price + delivery"
            />
          </Row>
          <div className="grid grid-cols-3 gap-2">
            <Row label="كسور">
              <Input
                type="number"
                min={0}
                max={4}
                value={computed.decimals ?? 0}
                onChange={(event) => onChange({ computed: { ...computed, decimals: Number(event.target.value) || 0 } })}
                className="h-8 text-[12px]"
              />
            </Row>
            <Row label="سابقة">
              <Input
                value={computed.prefix || ""}
                onChange={(event) => onChange({ computed: { ...computed, prefix: event.target.value } })}
                className="h-8 text-[12px]"
                placeholder="دج"
              />
            </Row>
            <Row label="لاحقة">
              <Input
                value={computed.suffix || ""}
                onChange={(event) => onChange({ computed: { ...computed, suffix: event.target.value } })}
                className="h-8 text-[12px]"
              />
            </Row>
          </div>
          <p className="text-[10.5px] leading-relaxed text-muted-foreground">
            استخدم مفاتيح الحقول الرقمية مثل <span className="font-mono">{others.find((item) => item.type === "number")?.key || "cf_quantity"}</span>{" "}
            و<span className="font-mono">quantity</span> و<span className="font-mono">price</span> و<span className="font-mono">delivery</span>.
          </p>
        </div>
      ) : null}

      {showSteps ? (
        <Row label="الخطوة التي تظهر فيها الخانة">
          <Select
            value={field.step == null ? "last" : String(field.step)}
            onValueChange={(value) => onChange({ step: value === "last" ? null : Number(value) })}
          >
            <SelectTrigger className="h-8 text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {steps.map((step, index) => (
                <SelectItem key={index} value={String(index)}>
                  {index + 1}. {step.title}
                </SelectItem>
              ))}
              <SelectItem value="last">الخطوة الأخيرة (قبل الملخص)</SelectItem>
            </SelectContent>
          </Select>
        </Row>
      ) : null}

      <div className="rounded-md border border-border bg-card p-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-medium text-foreground">منطق شرطي</span>
          <Switch
            checked={isConditional}
            onCheckedChange={(value) =>
              onChange({
                conditional: value
                  ? { mode: "and", action: "show", rules: [{ key: others[0]?.key || "", op: "eq", value: "" }] }
                  : null,
              })
            }
          />
        </div>

        {isConditional ? (
          <div className="mt-2">
            <ConditionRulesEditor field={field} fields={fields} onChange={onChange} />
          </div>
        ) : null}
      </div>
    </div>
  );
}