import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Clock3, Loader2, Pencil, Play, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteSheetSync,
  listSheetSyncs,
  resolveSheetConflict,
  runDueSheets,
  runSheetSyncNow,
} from "@/lib/sheets-fns";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import SheetDialog from "@/components/integrations/SheetDialog";

const dateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { timeZone: "UTC", dateStyle: "short", timeStyle: "short" });
};

const DIRECTION = { pull: "سحب من الجدول", push: "دفع إلى الجدول", two_way: "ثنائي الاتجاه" };
const STATUS = {
  never: { label: "لم تُشغّل", className: "chip-neutral" },
  success: { label: "ناجحة", className: "chip-success" },
  failed: { label: "فاشلة", className: "chip-danger" },
  conflicts: { label: "تعارضات", className: "chip-warning" },
};

export default function SheetsPanel() {
  const queryClient = useQueryClient();
  const fetchSyncs = useServerFn(listSheetSyncs);
  const runNow = useServerFn(runSheetSyncNow);
  const runDue = useServerFn(runDueSheets);
  const removeSync = useServerFn(deleteSheetSync);
  const resolveConflict = useServerFn(resolveSheetConflict);

  const { data = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ["sheet-syncs"],
    queryFn: () => fetchSyncs(),
  });
  const [dialog, setDialog] = useState({ open: false, sync: null });
  const autoRan = useRef(false);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["sheet-syncs"] });
    queryClient.invalidateQueries({ queryKey: ["integration-log"] });
  };

  const runMutation = useMutation({
    mutationFn: (id) => runNow({ data: { id } }),
    onSuccess: (result) => {
      toast.success(result.message || "تمت المزامنة");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّرت المزامنة"),
  });

  const dueMutation = useMutation({
    mutationFn: () => runDue(),
    onSuccess: (result) => {
      if (result.ran) toast.success(`شُغّلت ${result.ran} مزامنة مستحقة`);
      refresh();
    },
    onError: () => refresh(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => removeSync({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف المزامنة");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر الحذف"),
  });

  const conflictMutation = useMutation({
    mutationFn: (payload) => resolveConflict({ data: payload }),
    onSuccess: (result) => {
      toast.success(result.remaining ? `بقي ${result.remaining} تعارض` : "تم حل التعارضات");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر حل التعارض"),
  });

  // Catch-up run: a 15-minute schedule keeps working while the page is open.
  useEffect(() => {
    if (autoRan.current || !data.length) return;
    autoRan.current = true;
    const due = data.some((sync) => {
      if (!sync.is_enabled || !sync.schedule_minutes) return false;
      if (!sync.last_run_at) return true;
      return Date.now() - new Date(sync.last_run_at).getTime() >= sync.schedule_minutes * 60_000;
    });
    if (due) dueMutation.mutate();
  }, [data]);

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title="مزامنة Google Sheets"
          description="اقرأ الأسعار والمخزون من جدول، أو اكتب تغييراتك فيه، مع كشف التعارض"
          action={
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => refetch()} disabled={isFetching}>
                <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> تحديث
              </Button>
              <Button size="sm" className="gap-1.5" onClick={() => setDialog({ open: true, sync: null })}>
                <Plus className="h-3.5 w-3.5" /> مزامنة جديدة
              </Button>
            </div>
          }
        />

        {isLoading ? (
          <div className="grid place-items-center py-12"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : !data.length ? (
          <div className="px-4 py-12 text-center">
            <p className="text-[13px] font-semibold">لا توجد مزامنات بعد</p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              أنشئ مزامنة، الصق رابط الجدول، واربط الأعمدة بعد قراءتها.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {data.map((sync) => {
              const meta = STATUS[sync.last_status] || STATUS.never;
              return (
                <div key={sync.id} className="p-4 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                        {sync.name}
                        <span className={`rounded-full px-2 py-0.5 text-[10.5px] ${meta.className}`}>{meta.label}</span>
                        {!sync.is_enabled ? <span className="chip-neutral rounded-full px-2 py-0.5 text-[10.5px]">معطّلة</span> : null}
                      </p>
                      <p className="mt-1 text-[11.5px] text-muted-foreground">
                        {DIRECTION[sync.direction]} · {sync.schedule_minutes ? `كل ${sync.schedule_minutes} دقيقة` : "يدوي"} · آخر تشغيل {dateLabel(sync.last_run_at)}
                      </p>
                      {sync.last_message ? <p className="mt-1 text-[11.5px] text-muted-foreground">{sync.last_message}</p> : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 gap-1 text-[11px]"
                        onClick={() => runMutation.mutate(sync.id)}
                        disabled={runMutation.isPending || !sync.is_enabled}
                      >
                        {runMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
                        مزامنة الآن
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 gap-1 text-[11px]" onClick={() => setDialog({ open: true, sync })}>
                        <Pencil className="h-3 w-3" /> تعديل
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 gap-1 text-[11px] text-destructive"
                        onClick={() => deleteMutation.mutate(sync.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-3 w-3" /> حذف
                      </Button>
                    </div>
                  </div>

                  {sync.conflicts?.length ? (
                    <div className="mt-3 rounded-md border border-border bg-paper-2/40 p-3">
                      <p className="flex items-center gap-1.5 text-[11.5px] font-semibold">
                        <AlertTriangle className="h-3.5 w-3.5" /> تعارض بين نسختين — اختر الأحدث
                      </p>
                      <div className="mt-2 space-y-2">
                        {sync.conflicts.map((conflict) => (
                          <div key={conflict.sku || conflict.name} className="flex flex-wrap items-center gap-2 rounded border border-border bg-card px-2.5 py-2">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[11.5px] font-medium">{conflict.name}</p>
                              <p className="num text-[10.5px] text-muted-foreground">
                                محلي: {conflict.local?.price} دج / {conflict.local?.stock_quantity} قطعة — الجدول: {conflict.remote?.price} دج / {conflict.remote?.stock_quantity} قطعة
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[10.5px]"
                              onClick={() => conflictMutation.mutate({ id: sync.id, sku: conflict.sku || conflict.name, choice: "local" })}
                              disabled={conflictMutation.isPending}
                            >
                              اعتماد المحلي
                            </Button>
                            <Button
                              size="sm"
                              className="h-7 text-[10.5px]"
                              onClick={() => conflictMutation.mutate({ id: sync.id, sku: conflict.sku || conflict.name, choice: "remote" })}
                              disabled={conflictMutation.isPending}
                            >
                              اعتماد الجدول
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

        <p className="flex items-start gap-1.5 border-t border-border px-4 py-3 text-[11px] leading-relaxed text-muted-foreground sm:px-5">
          <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          الجدولة كل 15 دقيقة تُنفّذ تلقائياً عند فتح الصفحة إن حان موعدها. التشغيل المجدول على مدار الساعة يحتاج تفعيل
          Scheduled Workflows في لوحة المنصة.
        </p>
      </Panel>

      <SheetDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
        sync={dialog.sync}
        onSaved={refresh}
      />
    </div>
  );
}