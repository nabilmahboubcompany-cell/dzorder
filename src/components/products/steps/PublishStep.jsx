import { useState } from "react";
import { CalendarClock, Check, Layers, Star, Tag, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const STATUSES = [
  { value: "draft", label: "مسودة", hint: "محفوظ ولا يظهر في المتجر" },
  { value: "published", label: "منشور", hint: "ظاهر للزبائن الآن" },
  { value: "scheduled", label: "مجدول", hint: "يظهر في وقت محدد" },
];

export default function PublishStep({ form, update, rows = [], errors = {}, onGoStep }) {
  const [groupDraft, setGroupDraft] = useState("");
  const [tagDraft, setTagDraft] = useState("");
  const groups = form.groups || [];
  const tags = form.tags || [];

  const addChip = (key, value, draftSetter) => {
    const clean = value.trim();
    if (!clean) return;
    const list = form[key] || [];
    if (!list.includes(clean)) update(key, [...list, clean].slice(0, 20));
    draftSetter("");
  };

  const checklist = [
    { key: "name", label: "اسم المنتج", done: Boolean(form.name.trim()), step: 0 },
    { key: "images", label: "صورة واحدة على الأقل", done: (form.images || []).length > 0, step: 1 },
    {
      key: "variants",
      label: form.has_variants ? `تركيبات الخيارات (${rows.length})` : "بدون خيارات",
      done: !form.has_variants || rows.length > 0,
      step: 2,
    },
    { key: "price", label: "سعر البيع", done: Number(form.price) > 0, step: 3 },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="font-display text-[15px] font-semibold text-foreground">حالة النشر</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {STATUSES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => update("publish_status", item.value)}
              className={cn(
                "rounded-lg border p-3 text-start transition-colors",
                form.publish_status === item.value
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border hover:bg-paper-2",
              )}
            >
              <span className="text-[12.5px] font-semibold">{item.label}</span>
              <span className="mt-0.5 block text-[10.5px] text-muted-foreground">{item.hint}</span>
            </button>
          ))}
        </div>

        {form.publish_status === "scheduled" ? (
          <div className="mt-3 space-y-1.5">
            <Label className="flex items-center gap-1.5 text-[12px]">
              <CalendarClock className="h-3.5 w-3.5" /> وقت النشر
            </Label>
            <Input
              type="datetime-local"
              value={form.publish_at}
              onChange={(event) => update("publish_at", event.target.value)}
              className={cn(errors.publish_at && "border-destructive")}
            />
            {errors.publish_at ? (
              <p className="text-[11.5px] font-medium text-destructive">{errors.publish_at}</p>
            ) : (
              <p className="text-[10.5px] text-muted-foreground">يبقى مخفياً عن المتجر حتى يحين الوقت.</p>
            )}
          </div>
        ) : null}

        <div className="mt-3 flex items-center justify-between rounded-md border border-border px-3 py-2">
          <div className="flex items-start gap-2">
            <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <div>
              <p className="text-[12.5px] font-medium text-foreground">منتج مميز</p>
              <p className="text-[11px] text-muted-foreground">يُبرز في الواجهة وفي المجموعات المختارة.</p>
            </div>
          </div>
          <Switch checked={form.is_featured} onCheckedChange={(value) => update("is_featured", value)} />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="flex items-center gap-2 font-display text-[15px] font-semibold text-foreground">
          <Layers className="h-4 w-4 text-primary" /> المجموعات والوسوم
        </h3>

        <div className="mt-3 space-y-3">
          <div className="space-y-1.5">
            <Label className="text-[12px]">المجموعات</Label>
            <div className="flex flex-wrap gap-1.5">
              {groups.map((group) => (
                <span key={group} className="inline-flex items-center gap-1 rounded-full bg-paper-2 px-2.5 py-1 text-[11px]">
                  {group}
                  <button type="button" onClick={() => update("groups", groups.filter((item) => item !== group))} aria-label="حذف المجموعة">
                    <X className="h-3 w-3 text-muted-foreground" />
                  </button>
                </span>
              ))}
            </div>
            <Input
              value={groupDraft}
              onChange={(event) => setGroupDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addChip("groups", groupDraft, setGroupDraft);
                }
              }}
              placeholder="مجموعة ثم Enter — مثل: صيف 2026"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5 text-[12px]">
              <Tag className="h-3.5 w-3.5" /> الوسوم
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-paper-2 px-2.5 py-1 text-[11px]">
                  {tag}
                  <button type="button" onClick={() => update("tags", tags.filter((item) => item !== tag))} aria-label="حذف الوسم">
                    <X className="h-3 w-3 text-muted-foreground" />
                  </button>
                </span>
              ))}
            </div>
            <Input
              value={tagDraft}
              onChange={(event) => setTagDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === ",") {
                  event.preventDefault();
                  addChip("tags", tagDraft, setTagDraft);
                }
              }}
              placeholder="وسم ثم Enter — مثل: قطن"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="font-display text-[15px] font-semibold text-foreground">جاهزية النشر</h3>
        <div className="mt-2 divide-y divide-border">
          {checklist.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onGoStep(item.step)}
              className="flex w-full items-center justify-between gap-2 py-2 text-start"
            >
              <span className="text-[12.5px] text-foreground">{item.label}</span>
              <span
                className={cn(
                  "grid h-5 w-5 place-items-center rounded-full",
                  item.done ? "bg-primary text-primary-foreground" : "bg-paper-2 text-muted-foreground",
                )}
              >
                <Check className="h-3 w-3" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}