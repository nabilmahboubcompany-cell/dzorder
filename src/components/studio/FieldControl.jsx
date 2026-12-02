import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import ImageUploader from "@/components/media/ImageUploader";
import { cn } from "@/lib/utils";

export default function FieldControl({ field, value, onChange }) {
  if (field.kind === "text") {
    return (
      <Input
        value={value ?? ""}
        maxLength={field.max}
        onChange={(event) => onChange(event.target.value)}
        className="h-9"
      />
    );
  }

  if (field.kind === "textarea") {
    return (
      <Textarea
        rows={3}
        value={value ?? ""}
        maxLength={field.max}
        onChange={(event) => onChange(event.target.value)}
        className="text-[13px]"
      />
    );
  }

  if (field.kind === "select") {
    return (
      <div className="flex flex-wrap gap-1.5">
        {field.options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
              value === option.value
                ? "border-primary bg-accent text-accent-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    );
  }

  if (field.kind === "toggle") {
    return <Switch checked={!!value} onCheckedChange={onChange} />;
  }

  if (field.kind === "number") {
    return (
      <Input
        type="number"
        min={field.min}
        max={field.max}
        value={value ?? field.default}
        onChange={(event) => onChange(Number(event.target.value))}
        className="num h-9 w-24"
      />
    );
  }

  if (field.kind === "date") {
    return (
      <Input
        type="date"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className="num h-9 w-44"
      />
    );
  }

  if (field.kind === "image") {
    return (
      <ImageUploader
        value={value ? [value] : []}
        onChange={(next) => onChange(next[next.length - 1] || "")}
        max={1}
        hint="صورة واحدة لهذا القسم."
      />
    );
  }

  if (field.kind === "items") {
    const items = Array.isArray(value) ? value : [];
    const setItem = (index, key, next) =>
      onChange(items.map((item, i) => (i === index ? { ...item, [key]: next } : item)));
    const removeItem = (index) => onChange(items.filter((_, i) => i !== index));
    const addItem = () => {
      const row = {};
      field.itemFields.forEach((itemField) => {
        row[itemField.key] = "";
      });
      onChange([...items, row]);
    };

    return (
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={index} className="rounded-md border border-border bg-paper-2/60 p-2">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="num text-[10.5px] font-semibold text-muted-foreground">#{index + 1}</span>
              <button
                type="button"
                onClick={() => removeItem(index)}
                aria-label="حذف"
                className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-card hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1.5">
              {field.itemFields.map((itemField) =>
                itemField.image ? (
                  <div key={itemField.key}>
                    <p className="mb-1 text-[10.5px] text-muted-foreground">{itemField.label}</p>
                    <ImageUploader
                      value={item?.[itemField.key] ? [item[itemField.key]] : []}
                      onChange={(next) => setItem(index, itemField.key, next[next.length - 1] || "")}
                      max={1}
                      hint=""
                    />
                  </div>
                ) : (
                  <Input
                    key={itemField.key}
                    value={item?.[itemField.key] ?? ""}
                    maxLength={itemField.max}
                    placeholder={itemField.label}
                    onChange={(event) => setItem(index, itemField.key, event.target.value)}
                    className="h-8 bg-card text-[12.5px]"
                  />
                ),
              )}
            </div>
          </div>
        ))}
        {items.length < field.max ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addItem}
            className="h-8 gap-1.5 rounded-md border-dashed text-[11.5px]"
          >
            <Plus className="h-3.5 w-3.5" /> إضافة عنصر
          </Button>
        ) : null}
      </div>
    );
  }

  return null;
}