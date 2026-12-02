import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// محرر قائمة صغيرة: حقول مخصصة (اسم/قيمة) أو مميزات (نص واحد).
export default function ListEditor({
  items = [],
  onChange,
  single = false,
  addLabel = "إضافة",
  firstPlaceholder = "الاسم",
  secondPlaceholder = "القيمة",
}) {
  const rows = (items || []).map((item) =>
    single ? { value: String(item || "") } : { name: item?.name || "", value: item?.value || "" },
  );

  const emit = (next) => onChange(single ? next.map((row) => row.value) : next);
  const patch = (index, key, value) => emit(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));

  return (
    <div className="space-y-1.5">
      {rows.map((row, index) => (
        <div key={index} className={single ? "flex items-center gap-1" : "grid grid-cols-[1fr_1fr_auto] gap-1"}>
          <Input
            value={row[single ? "value" : "name"]}
            onChange={(event) => patch(index, single ? "value" : "name", event.target.value)}
            placeholder={firstPlaceholder}
            className="h-8 text-[12px]"
          />
          {single ? null : (
            <Input
              value={row.value}
              onChange={(event) => patch(index, "value", event.target.value)}
              placeholder={secondPlaceholder}
              className="h-8 text-[12px]"
            />
          )}
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-destructive"
            onClick={() => emit(rows.filter((_, i) => i !== index))}
            aria-label="حذف"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-7 gap-1 text-[11px]"
        onClick={() => emit([...rows, single ? { value: "" } : { name: "", value: "" }])}
      >
        <Plus className="h-3 w-3" /> {addLabel}
      </Button>
    </div>
  );
}