import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, Loader2, RefreshCw, Settings2, Zap } from "lucide-react";
import { toast } from "sonner";
import { saveAppConnection, syncAppNow } from "@/lib/apps-fns";
import { Button } from "@/components/ui/button";
import AppConfigDialog from "@/components/apps/AppConfigDialog";
import AppSyncLog from "@/components/apps/AppSyncLog";

const dateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { timeZone: "UTC", dateStyle: "short", timeStyle: "short" });
};

const STATUS = {
  never: { label: "لم تُشغّل", className: "chip-neutral" },
  success: { label: "آخر مزامنة ناجحة", className: "chip-success" },
  failed: { label: "آخر مزامنة فاشلة", className: "chip-danger" },
};

export default function AppCard({ app, onChanged }) {
  const queryClient = useQueryClient();
  const toggleApp = useServerFn(saveAppConnection);
  const syncNow = useServerFn(syncAppNow);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showLog, setShowLog] = useState(false);

  const enabled = app.status === "enabled";
  const statusMeta = STATUS[app.last_status] || STATUS.never;

  const toggleMutation = useMutation({
    mutationFn: () => toggleApp({ data: { app_key: app.key, enabled: !enabled } }),
    onSuccess: () => {
      toast.success(enabled ? "تم تعطيل التطبيق" : "تم تفعيل التطبيق");
      queryClient.invalidateQueries({ queryKey: ["apps"] });
      queryClient.invalidateQueries({ queryKey: ["integration-log"] });
      onChanged?.();
    },
    onError: (error) => toast.error(error?.message || "تعذّر التغيير"),
  });

  const syncMutation = useMutation({
    mutationFn: () => syncNow({ data: { app_key: app.key } }),
    onSuccess: (result) => {
      toast.success(`تمت المزامنة: ${result.created} جديد · ${result.updated} محدّث`);
      queryClient.invalidateQueries({ queryKey: ["apps"] });
      queryClient.invalidateQueries({ queryKey: ["app-logs", app.key] });
      queryClient.invalidateQueries({ queryKey: ["integration-log"] });
      onChanged?.();
    },
    onError: (error) => toast.error(error?.message || "تعذّرت المزامنة"),
  });

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[13.5px] font-semibold">
              {app.name}
              <span className={`rounded-full px-2 py-0.5 text-[10px] ${enabled ? "chip-success" : "chip-neutral"}`}>
                {enabled ? "مفعّل" : "معطّل"}
              </span>
            </p>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">{app.tagline}</p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[10.5px]">
          <span className={`rounded-full px-2 py-0.5 ${statusMeta.className}`}>{statusMeta.label}</span>
          <span className="text-muted-foreground">آخر مزامنة {dateLabel(app.last_sync_at)}</span>
          <span className="num text-muted-foreground">· {app.synced_products} منتج · {app.sync_count} تشغيل</span>
        </div>
        {app.last_message ? <p className="mt-1.5 text-[11px] text-muted-foreground">{app.last_message}</p> : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {app.key === "google_sheets" ? (
            <Button asChild size="sm" variant="outline" className="h-7 gap-1 text-[11px]">
              <Link to="/integrations/sheets"><Zap className="h-3 w-3" /> إدارة المزامنة</Link>
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="h-7 gap-1 text-[11px]"
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending || !enabled}
            >
              {syncMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
              مزامنة الآن
            </Button>
          )}
          <Button size="sm" variant="ghost" className="h-7 gap-1 text-[11px]" onClick={() => setDialogOpen(true)}>
            <Settings2 className="h-3 w-3" /> الصلاحيات والإعداد
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className={`h-7 gap-1 text-[11px] ${enabled ? "text-destructive" : ""}`}
            onClick={() => toggleMutation.mutate()}
            disabled={toggleMutation.isPending}
          >
            {toggleMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            {enabled ? "تعطيل" : "تفعيل"}
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setShowLog((value) => !value)}
          className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronDown className={`h-3 w-3 transition-transform ${showLog ? "rotate-180" : ""}`} /> سجل المزامنة
        </button>
        {showLog ? <AppSyncLog appKey={app.key} /> : null}
      </div>

      <AppConfigDialog
        app={app}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ["apps"] });
          onChanged?.();
        }}
      />
    </div>
  );
}