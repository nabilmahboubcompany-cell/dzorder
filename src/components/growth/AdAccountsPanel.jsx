import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plug, Plus, RefreshCw, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";
import { deleteAdAccount, listAdAccounts, syncAdAccount, testAdAccount } from "@/lib/ad-account-fns";
import { formatDateTime } from "@/lib/constants";
import { EmptyState, Panel, PanelHeader } from "@/components/dashboard/ui";
import AdAccountDialog from "@/components/finance/AdAccountDialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PLATFORM_LABEL = { meta: "Meta", tiktok: "TikTok", google: "Google" };

const STATUS = {
  connected: { label: "متصل", tone: "chip-success" },
  disconnected: { label: "غير متصل", tone: "chip-neutral" },
  error: { label: "خطأ", tone: "chip-danger" },
};

export default function AdAccountsPanel({ onChanged }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const accountsFn = useServerFn(listAdAccounts);
  const syncFn = useServerFn(syncAdAccount);
  const testFn = useServerFn(testAdAccount);
  const removeFn = useServerFn(deleteAdAccount);

  const { data, isLoading } = useQuery({ queryKey: ["ad-accounts"], queryFn: () => accountsFn() });
  const accounts = data?.accounts || [];

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["ad-accounts"] });
    onChanged?.();
  };

  const syncMutation = useMutation({
    mutationFn: (id) => syncFn({ data: { id, days: 30 } }),
    onSuccess: (result) => {
      if (result?.created) toast.success(`تم جلب ${result.created} سجل إنفاق جديد`);
      else toast.info("لا سجلات إنفاق جديدة في آخر 30 يوماً");
      if (result?.missingRate) toast.warning(`${result.missingRate} سجل بلا سعر صرف ليومه — أضف السعر ثم أعد المزامنة`);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذرت المزامنة"),
  });

  const testMutation = useMutation({
    mutationFn: (id) => testFn({ data: { id } }),
    onSuccess: () => {
      toast.success("الاتصال سليم");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "فشل الاتصال"),
  });

  const removeMutation = useMutation({
    mutationFn: (id) => removeFn({ data: { id } }),
    onSuccess: () => {
      toast.success("تم فصل الحساب");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الفصل"),
  });

  return (
    <Panel>
      <PanelHeader
        title="حسابات الإعلانات"
        description="اربط حساب Meta أو TikTok لسحب الإنفاق تلقائياً بدل إدخاله يدوياً"
        action={
          <Button
            size="sm"
            className="h-8 gap-1.5 text-[12px]"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" /> ربط حساب
          </Button>
        }
      />
      {isLoading ? (
        <div className="grid place-items-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : accounts.length === 0 ? (
        <EmptyState
          icon={Plug}
          title="لا حسابات إعلانية مرتبطة"
          description="أضف حساب Meta أو TikTok مع توكن الوصول، وسيُسحب إنفاق حملاتك ويُحوّل إلى الدينار بسعر يومه."
          action={
            <Button
              className="gap-2"
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> ربط حساب
            </Button>
          }
        />
      ) : (
        <div className="grid gap-2 p-3 sm:grid-cols-2">
          {accounts.map((account) => {
            const status = STATUS[account.status] || STATUS.disconnected;
            const syncing = syncMutation.isPending && syncMutation.variables === account.id;
            const testing = testMutation.isPending && testMutation.variables === account.id;
            return (
              <div key={account.id} className="rounded-lg border border-border bg-paper-2/40 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-foreground">
                      {PLATFORM_LABEL[account.platform] || account.platform}
                      {account.account_name ? ` · ${account.account_name}` : ""}
                    </p>
                    <p className="num truncate text-[11px] text-muted-foreground">{account.account_id}</p>
                  </div>
                  <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-medium", status.tone)}>{status.label}</span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5 text-[10.5px] text-muted-foreground">
                  <span className="rounded bg-card px-1.5 py-0.5">{account.currency}</span>
                  {account.spend_sync_enabled ? <span className="rounded bg-card px-1.5 py-0.5">سحب الإنفاق</span> : null}
                  {account.capi_enabled ? (
                    <span className="flex items-center gap-1 rounded bg-card px-1.5 py-0.5">
                      <Zap className="h-3 w-3" /> CAPI
                    </span>
                  ) : null}
                </div>

                {account.last_sync_at ? (
                  <p className="mt-1.5 text-[10.5px] text-muted-foreground">آخر مزامنة {formatDateTime(account.last_sync_at)}</p>
                ) : null}
                {account.last_error ? <p className="mt-1 line-clamp-2 text-[10.5px] text-destructive">{account.last_error}</p> : null}

                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    className="h-7 gap-1 px-2 text-[11.5px]"
                    onClick={() => syncMutation.mutate(account.id)}
                    disabled={syncing}
                  >
                    <RefreshCw className={cn("h-3 w-3", syncing && "animate-spin")} /> مزامنة
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-[11.5px]"
                    onClick={() => testMutation.mutate(account.id)}
                    disabled={testing}
                  >
                    {testing ? "جارٍ الاختبار…" : "اختبار"}
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-[11.5px]" onClick={() => { setEditing(account); setOpen(true); }}>
                    تعديل
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0 text-destructive"
                    onClick={() => removeMutation.mutate(account.id)}
                    disabled={removeMutation.isPending}
                    aria-label="فصل"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AdAccountDialog open={open} onOpenChange={setOpen} account={editing} onSaved={refresh} />
    </Panel>
  );
}