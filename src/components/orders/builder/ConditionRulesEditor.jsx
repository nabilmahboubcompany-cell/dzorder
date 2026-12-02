import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CONDITION_ACTIONS, CONDITION_OPERATORS, conditionRules } from "@/lib/order-form";

// محرر قاعدة الظهور: مجموعة شروط AND/OR، كل شرط يربط حقلاً بقيمة.
// الشكل المحفوظ: { mode: "and"|"or", rules: [{key, op, value}], action }.
export default function ConditionRulesEditor({ field, fields = [], onChange }) {
  const others = fields.filter((item) => item.key !== field.key && item.enabled);
  const condition = field.conditional || {};
  const rules = conditionRules(condition);
  const mode = condition.mode === "or" ? "or" : "and";
  const action = condition.action || "show";

  const save = (nextRules, nextMode = mode, nextAction = action) =>
    onChange({
      conditional: {
        mode: nextMode,
        action: nextAction,
        rules: nextRules.map((rule) => ({
          key: rule.key || others[0]?.key || "",
          op: rule.op || "eq",
          value: rule.value || "",
        })),
      },
    });

  const patchRule = (index, changes) =>
    save(rules.map((rule, position) => (position === index ? { ...rule, ...changes } : rule)));

  const addRule = () => save([...rules, { key: others[0]?.key || "", op: "eq", value: "" }]);

  const removeRule = (index) => {
    const next = rules.filter((_, position) => position !== index);
    if (!next.length) onChange({ conditional: null });
    else save(next);
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Select value={action} onValueChange={(value) => save(rules, mode, value)}>
          <SelectTrigger className="h-8 text-[11.5px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CONDITION_ACTIONS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={mode} onValueChange={(value) => save(rules, value)}>
          <SelectTrigger className="h-8 text-[11.5px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="and">كل الشروط (AND)</SelectItem>
            <SelectItem value="or">أي شرط (OR)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {rules.map((rule, index) => (
        <div key={index} className="rounded-md border border-border bg-card p-2">
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Select value={rule.key || ""} onValueChange={(value) => patchRule(index, { key: value })}>
              <SelectTrigger className="h-8 text-[11.5px]">
                <SelectValue placeholder="اختر حقلاً" />
              </SelectTrigger>
              <SelectContent>
                {others.map((item) => (
                  <SelectItem key={item.key} value={item.key}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <button
              type="button"
              onClick={() => removeRule(index)}
              className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
              aria-label="حذف الشرط"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <Select value={rule.op || "eq"} onValueChange={(value) => patchRule(index, { op: value })}>
              <SelectTrigger className="h-8 text-[11.5px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONDITION_OPERATORS.map((operator) => (
                  <SelectItem key={operator.value} value={operator.value}>
                    {operator.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {["empty", "not_empty"].includes(rule.op) ? (
              <div />
            ) : (
              <Input
                value={rule.value || ""}
                onChange={(event) => patchRule(index, { value: event.target.value })}
                className="h-8 text-[12px]"
                placeholder="القيمة"
              />
            )}
          </div>
        </div>
      ))}

      {rules.length < 5 ? (
        <button
          type="button"
          onClick={addRule}
          className="inline-flex items-center gap-1 rounded-md border border-dashed border-line-strong px-2 py-1.5 text-[11px] font-medium text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
        >
          <Plus className="h-3 w-3" /> إضافة شرط
        </button>
      ) : null}
    </div>
  );
}