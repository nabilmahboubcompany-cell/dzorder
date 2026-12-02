import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Check, Paperclip } from "lucide-react";
import { cn } from "@/lib/utils";
import { OPTION_TYPES, computedValue, fieldRequired, fieldVisible } from "@/lib/order-form";
import { FIELD_BASE, FIELD_HEIGHT } from "@/components/shop/order/theme";

// Renders the merchant-defined part of any form (order, contact, survey…).
// System fields (name, phone, wilaya, address, notes) are drawn by the order
// forms themselves; everything here is dynamic and its answers travel with the
// order. Conditional visibility, max length and computed fields all follow the
// single definition in src/lib/order-form.js.
export default function CustomOrderFields({
  fields,
  values,
  onChange,
  errors = {},
  requiredMark = "*",
  spacing = "normal",
  compact = false,
  context = {},
}) {
  const [wilayas, setWilayas] = useState([]);
  const [uploading, setUploading] = useState("");
  const [localErrors, setLocalErrors] = useState({});

  useEffect(() => {
    let alive = true;
    base44.entities.Wilaya
      .list({ sort: "code", limit: 100 })
      .then((page) => {
        if (alive) setWilayas(page.items ?? page ?? []);
      })
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, []);

  const list = (fields || []).filter((field) => field.enabled);
  if (!list.length) return null;

  const gap = spacing === "compact" ? "gap-3" : spacing === "relaxed" ? "gap-5" : "gap-4";
  const set = (key, value) => onChange(key, value);
  const errorOf = (field) => errors[field.key] || localErrors[field.key];

  const labelFor = (field, required) => (
    <span className="flex items-baseline justify-between gap-2">
      <span className="text-[13.5px] font-semibold leading-tight text-[#1E1B18]">
        {field.label}
        {required ? (
          <span className="ms-1 inline-block h-1.5 w-1.5 rounded-full bg-[var(--of-accent)] align-middle" />
        ) : null}
      </span>
      {!required ? <span className="text-[11.5px] text-[#6B645C]">اختياري</span> : null}
    </span>
  );

  const messageFor = (field) => {
    const error = errorOf(field);
    if (error) return <p className="text-[12.5px] font-medium text-[#B3261E]">{error}</p>;
    if (field.description) return <p className="text-[12px] text-[#6B645C]">{field.description}</p>;
    return null;
  };

  const uploadFile = async (field, file) => {
    if (!file) return;
    const maxMb = Number(field.max_mb) || 5;
    if (file.size > maxMb * 1024 * 1024) {
      setLocalErrors((prev) => ({ ...prev, [field.key]: `الحجم الأقصى ${maxMb} ميغابايت` }));
      return;
    }
    setLocalErrors((prev) => ({ ...prev, [field.key]: "" }));
    setUploading(field.key);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      set(field.key, file_uri);
    } catch {
      setLocalErrors((prev) => ({ ...prev, [field.key]: "تعذر رفع الملف، حاول مرة أخرى" }));
    } finally {
      setUploading("");
    }
  };

  return (
    <div className={cn("grid", compact ? "grid-cols-1" : "sm:grid-cols-2", gap)}>
      {list.map((field) => {
        if (!fieldVisible(field, values)) return null;
        const value = values[field.key] ?? field.default_value ?? "";
        const required = fieldRequired(field, values);
        const span = field.full && !compact ? "sm:col-span-2" : "";

        if (field.type === "computed") {
          const shown = computedValue(field, values, context);
          return (
            <div key={field.key} className={cn("space-y-1.5", span)}>
              {labelFor(field, false)}
              <div className={cn(FIELD_BASE, "flex h-10 items-center justify-between px-4 text-[13.5px] font-semibold text-[#1E1B18]")}>
                <span>{shown || "—"}</span>
              </div>
              {field.description ? <p className="text-[12px] text-[#6B645C]">{field.description}</p> : null}
            </div>
          );
        }

        if (field.type === "hidden") return null;

        if (field.type === "checkbox") {
          const checked = value === "نعم";
          return (
            <label
              key={field.key}
              className={cn(
                "flex min-h-[52px] cursor-pointer items-start gap-3 rounded-[var(--of-radius,10px)] border-[1.5px] border-[#E7E1D9] bg-[#FBF9F6] px-4 py-3 transition",
                checked ? "border-[var(--of-accent)] bg-[var(--of-accent-soft)]" : "hover:border-[#D8D0C6]",
                span,
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-[1.5px] transition",
                  checked
                    ? "border-[var(--of-accent)] bg-[var(--of-accent)] text-[var(--of-on-accent)]"
                    : "border-[#D8D0C6] bg-white",
                )}
              >
                {checked ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
              </span>
              <input
                type="checkbox"
                className="sr-only"
                checked={checked}
                onChange={(event) => set(field.key, event.target.checked ? "نعم" : "")}
              />
              <span className="text-[13.5px] leading-snug text-[#1E1B18]">
                {field.label}
                {required ? <span className="ms-1 text-[var(--of-accent)]">{requiredMark}</span> : null}
                {field.description ? (
                  <span className="mt-0.5 block text-[12px] text-[#6B645C]">{field.description}</span>
                ) : null}
              </span>
            </label>
          );
        }

        if (field.type === "yesno") {
          return (
            <div key={field.key} className={cn("space-y-1.5", span)}>
              {labelFor(field, required)}
              <div className="flex gap-2.5">
                {["نعم", "لا"].map((option) => {
                  const active = value === option;
                  return (
                    <label
                      key={option}
                      className={cn(
                        "inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--of-radius,10px)] border-[1.5px] px-4 text-[13.5px] font-medium transition",
                        active
                          ? "border-[var(--of-accent)] bg-[var(--of-accent)] text-[var(--of-on-accent)]"
                          : "border-[#E7E1D9] bg-[#FBF9F6] text-[#1E1B18] hover:border-[#D8D0C6]",
                      )}
                    >
                      <input
                        type="radio"
                        name={field.key}
                        className="sr-only"
                        checked={active}
                        onChange={() => set(field.key, option)}
                      />
                      {option}
                    </label>
                  );
                })}
              </div>
              {messageFor(field)}
            </div>
          );
        }

        if (OPTION_TYPES.includes(field.type)) {
          const options = field.options || [];
          const selected = field.type === "multiselect" ? String(value).split("،").map((part) => part.trim()).filter(Boolean) : [];
          return (
            <div key={field.key} className={cn("space-y-1.5", span)}>
              {labelFor(field, required)}
              {field.type === "select" ? (
                <Select value={value} onValueChange={(next) => set(field.key, next)}>
                  <SelectTrigger className={cn(FIELD_BASE, FIELD_HEIGHT, "justify-between px-4 text-start")}>
                    <SelectValue placeholder={field.placeholder || "اختر"} />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {options.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="flex flex-wrap gap-2.5">
                  {options.map((option) => {
                    const active =
                      field.type === "multiselect" ? selected.includes(option) : value === option;
                    const toggle = () => {
                      if (field.type !== "multiselect") {
                        set(field.key, option);
                        return;
                      }
                      const next = active
                        ? selected.filter((part) => part !== option)
                        : [...selected, option];
                      set(field.key, next.join("، "));
                    };
                    return (
                      <label
                        key={option}
                        className={cn(
                          "inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--of-radius,10px)] border-[1.5px] px-4 text-[13.5px] font-medium transition",
                          active
                            ? "border-[var(--of-accent)] bg-[var(--of-accent)] text-[var(--of-on-accent)]"
                            : "border-[#E7E1D9] bg-[#FBF9F6] text-[#1E1B18] hover:border-[#D8D0C6]",
                        )}
                      >
                        <input
                          type={field.type === "multiselect" ? "checkbox" : "radio"}
                          name={field.key}
                          className="sr-only"
                          checked={active}
                          onChange={toggle}
                        />
                        {active ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                        {option}
                      </label>
                    );
                  })}
                </div>
              )}
              {messageFor(field)}
            </div>
          );
        }

        if (field.type === "address") {
          const [wilayaPart = "", municipalityPart = ""] = String(value).split(" — ");
          const write = (nextWilaya, nextMunicipality) =>
            set(field.key, [nextWilaya, nextMunicipality].filter(Boolean).join(" — "));
          return (
            <div key={field.key} className={cn("space-y-1.5", span)}>
              {labelFor(field, required)}
              <div className="grid gap-2 sm:grid-cols-2">
                <Select value={wilayaPart} onValueChange={(next) => write(next, municipalityPart)}>
                  <SelectTrigger className={cn(FIELD_BASE, FIELD_HEIGHT, "justify-between px-4 text-start")}>
                    <SelectValue placeholder="الولاية" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {wilayas.map((item) => (
                      <SelectItem key={item.code} value={item.name_ar}>
                        <span className="num me-2 text-[#6B645C]">{item.code}</span>
                        {item.name_ar}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={municipalityPart}
                  onChange={(event) => write(wilayaPart, event.target.value)}
                  placeholder="البلدية"
                  maxLength={field.max_length || 60}
                  className={cn(FIELD_BASE, FIELD_HEIGHT, "px-4")}
                />
              </div>
              {messageFor(field)}
            </div>
          );
        }

        if (field.type === "file") {
          const isImage = String(value || "").startsWith("image") || field.accept === "image";
          return (
            <div key={field.key} className={cn("space-y-1.5", span)}>
              {labelFor(field, required)}
              <label
                className={cn(
                  "flex min-h-[52px] cursor-pointer items-center gap-3 rounded-[var(--of-radius,10px)] border-[1.5px] border-dashed border-[#D8D0C6] bg-[#FBF9F6] px-4 py-3 text-[13px] text-[#6B645C]",
                  errorOf(field) ? "border-[#B3261E]" : "",
                )}
              >
                <Paperclip className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">
                  {uploading === field.key
                    ? "جارٍ الرفع…"
                    : value
                      ? isImage
                        ? "تم رفع الصورة"
                        : "تم رفع الملف"
                      : field.placeholder || "اختر ملفاً أو صورة"}
                </span>
                <input
                  type="file"
                  className="sr-only"
                  accept={field.accept === "image" ? "image/*" : field.accept === "pdf" ? ".pdf" : undefined}
                  onChange={(event) => uploadFile(field, event.target.files?.[0])}
                />
              </label>
              <p className="text-[11px] text-[#8A827A]">حد أقصى {field.max_mb || 5} ميغابايت — يُخزَّن الملف بشكل خاص</p>
              {messageFor(field)}
            </div>
          );
        }

        if (field.type === "textarea") {
          return (
            <div key={field.key} className={cn("space-y-1.5", span)}>
              {labelFor(field, required)}
              <Textarea
                rows={3}
                value={value}
                placeholder={field.placeholder}
                onChange={(event) => set(field.key, event.target.value)}
                maxLength={field.max_length || 500}
                className={cn(FIELD_BASE, "min-h-[84px] px-4 py-3")}
              />
              {messageFor(field)}
            </div>
          );
        }

        const inputType =
          field.type === "number"
            ? "number"
            : field.type === "date"
              ? "date"
              : field.type === "email"
                ? "email"
                : field.type === "phone"
                  ? "tel"
                  : "text";

        return (
          <div key={field.key} className={cn("space-y-1.5", span)}>
            {labelFor(field, required)}
            <Input
              type={inputType}
              dir={["phone", "email", "date", "number"].includes(field.type) ? "ltr" : undefined}
              inputMode={field.type === "number" ? "numeric" : field.type === "phone" ? "tel" : undefined}
              min={field.min_value ?? undefined}
              max={field.max_value ?? undefined}
              value={value}
              placeholder={field.placeholder}
              onChange={(event) => set(field.key, event.target.value)}
              maxLength={field.max_length || (field.type === "phone" ? 10 : 120)}
              className={cn(FIELD_BASE, FIELD_HEIGHT, "px-4")}
              aria-invalid={!!errorOf(field)}
            />
            {messageFor(field)}
          </div>
        );
      })}
    </div>
  );
}