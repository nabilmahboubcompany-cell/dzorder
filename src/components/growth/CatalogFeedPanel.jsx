import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, ExternalLink, Loader2, RefreshCw, Rss } from "lucide-react";
import { toast } from "sonner";
import { getFeedStatus } from "@/lib/feed-fns";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { formatDateTime } from "@/lib/constants";

export default function CatalogFeedPanel() {
  const statusFn = useServerFn(getFeedStatus);
  const [origin, setOrigin] = useState("");
  const [status, setStatus] = useState(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const load = useMutation({
    mutationFn: () => statusFn(),
    onSuccess: (result) => setStatus(result),
    onError: (error) => toast.error(error?.message || "تعذر تحميل حالة الكتالوج"),
  });

  useEffect(() => {
    load.mutate();
  }, []);

  const base = `${origin}/api/feed/${status?.slug || ""}`;
  const xmlUrl = base;
  const csvUrl = `${base}?format=csv`;

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("تم نسخ الرابط");
    } catch {
      toast.error("تعذر النسخ");
    }
  };

  return (
    <Panel>
      <PanelHeader
        title="كتالوج المنتجات (Feed)"
        description="رابط واحد لـ Meta وGoogle، يتحدّث تلقائياً عند تغيّر السعر أو المخزون"
        action={
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-[12px]"
            onClick={() => load.mutate()}
            disabled={load.isPending}
          >
            {load.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            تحديث
          </Button>
        }
      />

      {!status ? (
        <div className="grid place-items-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-4 p-4 sm:p-5">
          <div className="grid grid-cols-3 divide-x divide-x-reverse divide-border rounded-lg border border-border">
            <div className="px-3 py-3">
              <p className="text-[11.5px] text-muted-foreground">منتجات في الكتالوج</p>
              <p className="num mt-1 font-display text-xl font-bold text-foreground">{status.products}</p>
            </div>
            <div className="px-3 py-3">
              <p className="text-[11.5px] text-muted-foreground">متوفرة الآن</p>
              <p className="num mt-1 font-display text-xl font-bold text-accent-foreground">{status.in_stock}</p>
            </div>
            <div className="px-3 py-3">
              <p className="text-[11.5px] text-muted-foreground">حالة المتجر</p>
              <p className={`mt-1 text-[13px] font-semibold ${status.is_published ? "text-brand-700" : "text-destructive"}`}>
                {status.is_published ? "منشور" : "غير منشور"}
              </p>
            </div>
          </div>

          {[
            { label: "XML — Google Merchant", url: xmlUrl },
            { label: "CSV — Meta Catalog", url: csvUrl },
          ].map((row) => (
            <div key={row.label} className="rounded-lg border border-border bg-paper-2 p-3">
              <div className="flex items-center gap-2">
                <Rss className="h-4 w-4 text-primary" strokeWidth={1.75} />
                <p className="text-[12.5px] font-semibold text-foreground">{row.label}</p>
              </div>
              <p className="mt-1.5 break-all font-mono text-[11.5px] text-muted-foreground" dir="ltr">
                {row.url}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Button size="sm" variant="outline" className="h-8 gap-1.5 text-[12px]" onClick={() => copy(row.url)}>
                  <Copy className="h-3.5 w-3.5" /> نسخ
                </Button>
                <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-[12px]" asChild>
                  <a href={row.url} target="_blank" rel="noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" /> فتح
                  </a>
                </Button>
              </div>
            </div>
          ))}

          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            آخر تحديث للقراءة: {formatDateTime(status.updated_at)} — الرابط يُبنى من بيانات متجرك الحالية عند كل
            زيارة، لذا أي تغيير في السعر أو المخزون يظهر مباشرة في الكتالوج دون خطوة يدوية.
          </p>
        </div>
      )}
    </Panel>
  );
}