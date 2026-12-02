import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export default function PermissionPicker({ assignable = [], labels = {}, value = [], onChange, disabled }) {
  const toggle = (key) => {
    if (disabled) return;
    onChange(value.includes(key) ? value.filter((item) => item !== key) : [...value, key]);
  };

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {assignable.map((key) => (
        <label
          key={key}
          className="flex cursor-pointer items-start gap-2 rounded-lg border border-navy-100 bg-white px-3 py-2 text-xs text-navy-700"
        >
          <Checkbox checked={value.includes(key)} onCheckedChange={() => toggle(key)} disabled={disabled} className="mt-0.5" />
          <span>{labels[key] || key}</span>
        </label>
      ))}
    </div>
  );
}

export function PermissionSummary({ labels = {}, value = [] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {value.length === 0 ? <Label className="text-[11px] text-navy-400">لا توجد صلاحيات</Label> : null}
      {value.map((key) => (
        <span key={key} className="rounded-full bg-navy-50 px-2 py-0.5 text-[10px] text-navy-600">
          {labels[key] || key}
        </span>
      ))}
    </div>
  );
}