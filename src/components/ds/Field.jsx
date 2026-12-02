import { useId, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const CONTROL =
  "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-[13.5px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/35 disabled:opacity-60";

/**
 * حقل موحّد: text | number | phone | search | date | textarea | select | multiselect
 */
export default function Field({
  type = "text",
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder,
  hint,
  error,
  required = false,
  disabled = false,
  className,
  rows = 4,
  ...props
}) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={cn("w-full", className)}>
      {label ? (
        <label htmlFor={id} className="mb-1.5 flex items-center gap-1 text-[12.5px] font-semibold text-foreground">
          {label}
          {required ? <span className="text-danger-600">*</span> : null}
        </label>
      ) : null}

      {type === "select" ? (
        <Select value={value || undefined} onValueChange={(next) => onChange?.(next)} disabled={disabled}>
          <SelectTrigger id={id} aria-invalid={Boolean(error)} className={cn(CONTROL, "justify-between")}>
            <SelectValue placeholder={placeholder || "اختر"} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : type === "multiselect" ? (
        <MultiSelect id={id} value={value || []} onChange={onChange} options={options} placeholder={placeholder} disabled={disabled} />
      ) : type === "textarea" ? (
        <Textarea
          id={id}
          name={name}
          rows={rows}
          value={value || ""}
          onChange={(event) => onChange?.(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn("rounded-[10px] bg-card text-[13.5px]", error && "border-danger-500")}
        />
      ) : (
        <div className="relative">
          {type === "search" ? (
            <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-muted-foreground" strokeWidth={1.8} />
          ) : null}
          <Input
            id={id}
            name={name}
            type={type === "phone" ? "tel" : type === "search" ? "search" : type}
            inputMode={type === "phone" ? "tel" : type === "number" ? "numeric" : undefined}
            dir={type === "phone" || type === "number" || type === "date" ? "ltr" : undefined}
            value={value ?? ""}
            onChange={(event) => onChange?.(event.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            className={cn(CONTROL, "shadow-none", type === "search" && "ps-9", error && "border-danger-500")}
            {...props}
          />
        </div>
      )}

      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[11.5px] font-medium text-danger-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[11.5px] text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function MultiSelect({ id, value, onChange, options, placeholder, disabled }) {
  const [open, setOpen] = useState(false);
  const selected = options.filter((option) => value.includes(option.value));
  const toggle = (optionValue) => {
    onChange?.(value.includes(optionValue) ? value.filter((item) => item !== optionValue) : [...value, optionValue]);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          className={cn(CONTROL, "flex items-center justify-between gap-2 text-start")}
        >
          <span className={cn("truncate", selected.length === 0 && "text-muted-foreground")}>
            {selected.length ? selected.map((option) => option.label).join("، ") : placeholder || "اختر عناصر"}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-60" strokeWidth={1.8} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[--radix-popover-trigger-width] p-1">
        <div className="max-h-56 overflow-y-auto">
          {options.map((option) => {
            const active = value.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => toggle(option.value)}
                className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-[13px] text-foreground hover:bg-paper-2"
              >
                {option.label}
                <Check className={cn("h-4 w-4 text-primary", active ? "opacity-100" : "opacity-0")} strokeWidth={2} />
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}