import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import {
  deleteCancellationReason,
  deleteCustomStatus,
  reorderCustomStatuses,
  saveCancellationReason,
  saveCustomStatus,
  saveStatusTagSettings,
  useSuggestedReasons,
} from "@/lib/store-settings-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { COLOR_KEYS, ColorDot, STATUS_COLORS, StatusChip } from "@/components/settings/shared";

const emptyForm = { id: "", name: "", description: "", color: "green" };

export default function CustomStatusesTab({ hub, refresh }) {
  const toggleTags = useServerFn(saveStatusTagSettings);
  const saveStatus = useServerFn(saveCustomStatus);
  const removeStatus = useServerFn(deleteCustomStatus);
  const reorder = useServerFn(reorderCustomStatuses);
  const addReason = useServerFn(saveCancellationReason);
  const removeReason = useServerFn(deleteCancellationReason);
  const applySuggested = useServerFn(useSuggestedReasons);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState("");
  const [reason, setReason] = useState("");

  const statuses = hub?.statuses ?? [];
  const reasons = hub?.reasons ?? [];
  const enabled = hub?.setting?.status_tags_enabled === true;

  const run = async (key, fn, message) => {
    setBusy(key);
    try {
      await fn();
      refresh();
      toast.success(message);
    } catch (error) {
      toast.error(error?.message || "تعذر تنفيذ الإجراء");
    } finally {
      setBusy("");
    }
  };

  const submitStatus = async () => {
    if (form.name.trim().length < 1) {
      toast.error("اسم الحالة إلزامي");
      return;
    }
    setBusy("status");
    try {
      await saveStatus({
        data: {
          id: form.id || null,
          name: form.name,
          description: form.description,
          color: form.color,
          position: form.id ? statuses.find((row) => row.id === form.id)?.position ?? 0 : statuses.length,
        },
      });
      refresh();
      setOpen(false);
      setForm(emptyForm);
      toast.success(form.id ? "تم تحديث الحالة" : "تم إنشاء الحالة");
    } catch (error) {
      toast.error(error?.message || "تعذر حفظ الحالة");
    } finally {
      setBusy("");
    }
  };

  const move = (index, direction) => {
    const next = [...statuses];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    run("reorder", () => reorder({ data: { ids: next.map((row) => row.id) } }), "تم ترتيب الحالات");
  };

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title="علامات الحالة"
          description="علامة ملوّنة خاصة داخل الطلب لا يراها الزبون"
          action={
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] text-muted-foreground">{enabled ? "مفعّلة" : "موقوفة"}</span>
              <Switch
                checked={enabled}
                disabled={busy === "toggle"}
                onCheckedChange={(value) =>
                  run("toggle", () => toggleTags({ data: { enabled: value } }), value ? "تم تفعيل علامات الحالة" : "تم إيقاف العلامات")
                }
              />
            </div>
          }
        />
        <div className="p-4 sm:p-5">
          <p className="rounded-lg border border-border bg-paper-2/50 p-3 text-[11.5px] leading-relaxed text-muted-foreground">
            عند التفعيل يظهر في صفحة كل طلب اختيار حالة مخصصة مثل «تم الاتصال بالزبون» أو «بانتظار الرد». الإيقاف يخفي العلامات
            من الواجهة دون حذفها أو حذف الحالات نفسها.
          </p>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title="الحالات المخصصة"
          description={`${statuses.length} حالة`}
          action={
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => {
                setForm(emptyForm);
                setOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" /> إنشاء حالة مخصصة
            </Button>
          }
        />
        <div className="divide-y divide-border">
          {statuses.length === 0 ? (
            <p className="p-5 text-[12.5px] text-muted-foreground">لا توجد حالات بعد. أنشئ أول حالة لتنظيم متابعة الطلبات.</p>
          ) : (
            statuses.map((row, index) => (
              <div key={row.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <ColorDot color={row.color} />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">{row.name}</p>
                    {row.description ? (
                      <p className="truncate text-[11.5px] text-muted-foreground">{row.description}</p>
                    ) : null}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => move(index, -1)} disabled={index === 0}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => move(index, 1)}
                    disabled={index === statuses.length - 1}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => {
                      setForm({ id: row.id, name: row.name, description: row.description, color: row.color });
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive"
                    disabled={busy === row.id}
                    onClick={() => run(row.id, () => removeStatus({ data: { id: row.id } }), "تم حذف الحالة")}
                  >
                    {busy === row.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title="أسباب الإلغاء"
          description="ترتبط بالطلب عند الإلغاء وتظهر في تقرير «ما يكلّفك أكثر»"
          action={
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              disabled={busy === "suggested"}
              onClick={() => run("suggested", () => applySuggested({ data: {} }), "تمت إضافة الأسباب المقترحة")}
            >
              <Sparkles className="h-3.5 w-3.5" /> استخدام الأسباب المقترحة
            </Button>
          }
        />
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              placeholder="سبب إلغاء جديد، مثال: الزبون لم يرد"
              value={reason}
              maxLength={80}
              onChange={(event) => setReason(event.target.value)}
            />
            <Button
              className="shrink-0 gap-1.5"
              disabled={busy === "reason" || reason.trim().length < 2}
              onClick={() =>
                run(
                  "reason",
                  async () => {
                    await addReason({ data: { label: reason } });
                    setReason("");
                  },
                  "تمت إضافة السبب",
                )
              }
            >
              {busy === "reason" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} إضافة
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {reasons.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">لا توجد أسباب بعد.</p>
            ) : (
              reasons.map((row) => (
                <span
                  key={row.id}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[11.5px] text-foreground"
                >
                  {row.label}
                  <span className="num text-[10.5px] text-muted-foreground">({row.usage_count})</span>
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => run(`reason-${row.id}`, () => removeReason({ data: { id: row.id } }), "تم حذف السبب")}
                    aria-label="حذف السبب"
                  >
                    ×
                  </button>
                </span>
              ))
            )}
          </div>
        </div>
      </Panel>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{form.id ? "تعديل الحالة" : "إنشاء حالة مخصصة"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-[12px]">اسم الحالة *</Label>
              <Input
                value={form.name}
                maxLength={50}
                placeholder="تم الاتصال بالزبون"
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12px]">وصف اختياري</Label>
              <Textarea
                rows={2}
                maxLength={200}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[12px]">اللون</Label>
              <div className="flex flex-wrap gap-2">
                {COLOR_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setForm({ ...form, color: key })}
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] ${
                      form.color === key ? "border-foreground font-semibold" : "border-border text-muted-foreground"
                    }`}
                  >
                    <ColorDot color={key} /> {STATUS_COLORS[key].label}
                  </button>
                ))}
              </div>
              <div className="pt-1">
                <StatusChip label={form.name || "معاينة الحالة"} color={form.color} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={submitStatus} disabled={busy === "status"}>
              {busy === "status" ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}