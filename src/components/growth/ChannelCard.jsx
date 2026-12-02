import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Loader2, Pause, Play, RefreshCw, Trash2, Link2 } from "lucide-react";
import { toast } from "sonner";
import { deleteChannel, revealChannelToken, rotateChannelToken, setChannelStatus } from "@/lib/growth-fns";
import { Button } from "@/components/ui/button";
import { PROVIDERS } from "@/components/growth/ChannelDialog";
import { formatNumber } from "@/lib/constants";

const STATUS = {
  active: { label: "نشطة", className: "chip-success" },
  paused: { label: "موقوفة", className: "chip-neutral" },
  error: { label: "خطأ", className: "chip-danger" },
};

export default function ChannelCard({ channel, onChanged }) {
  const reveal = useServerFn(revealChannelToken);
  const rotate = useServerFn(rotateChannelToken);
  const setStatus = useServerFn(setChannelStatus);
  const remove = useServerFn(deleteChannel);
  const [url, setUrl] = useState("");

  const buildUrl = (token) => `${window.location.origin}/api/channel-ingest?token=${token}`;

  const revealMutation = useMutation({
    mutationFn: () => reveal({ data: { id: channel.id } }),
    onSuccess: (result) => setUrl(buildUrl(result.token)),
    onError: (error) => toast.error(error?.message || "تعذر إظهار الرابط"),
  });

  const rotateMutation = useMutation({
    mutationFn: () => rotate({ data: { id: channel.id } }),
    onSuccess: (result) => {
      setUrl(buildUrl(result.token));
      toast.success("تم إنشاء رابط جديد، والرابط القديم توقف");
      onChanged?.();
    },
    onError: (error) => toast.error(error?.message || "تعذر تدوير الرمز"),
  });

  const statusMutation = useMutation({
    mutationFn: (status) => setStatus({ data: { id: channel.id, status } }),
    onSuccess: () => onChanged?.(),
    onError: (error) => toast.error(error?.message || "تعذر تحديث الحالة"),
  });

  const removeMutation = useMutation({
    mutationFn: () => remove({ data: { id: channel.id } }),
    onSuccess: () => {
      toast.success("تم حذف القناة");
      onChanged?.();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("تم نسخ الرابط");
    } catch {
      toast.error("تعذر النسخ، انسخه يدوياً");
    }
  };

  const meta = STATUS[channel.status] || STATUS.active;
  const providerLabel = PROVIDERS.find((item) => item.value === channel.provider)?.label || channel.provider;

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate font-display text-[14.5px] font-semibold text-foreground">{channel.label}</p>
            <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${meta.className}`}>{meta.label}</span>
          </div>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            {providerLabel} · {formatNumber(channel.orders_count)} طلب مستلم
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            className="h-8 gap-1.5 text-[11.5px]"
            onClick={() => statusMutation.mutate(channel.status === "active" ? "paused" : "active")}
            disabled={statusMutation.isPending}
          >
            {channel.status === "active" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {channel.status === "active" ? "إيقاف" : "تفعيل"}
          </Button>
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive" onClick={() => removeMutation.mutate()} disabled={removeMutation.isPending} aria-label="حذف القناة">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {url ? (
        <div className="mt-3 flex items-center gap-2 rounded-md border border-border bg-paper-2 p-2">
          <code className="min-w-0 flex-1 truncate text-[11px] text-foreground" dir="ltr">{url}</code>
          <Button size="sm" variant="outline" className="h-7 gap-1 px-2 text-[11px]" onClick={copy}>
            <Copy className="h-3 w-3" /> نسخ
          </Button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" className="h-8 gap-1.5 text-[11.5px]" onClick={() => revealMutation.mutate()} disabled={revealMutation.isPending}>
            {revealMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />} إظهار الرابط
          </Button>
          <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-[11.5px]" onClick={() => rotateMutation.mutate()} disabled={rotateMutation.isPending}>
            {rotateMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} رابط جديد
          </Button>
        </div>
      )}
    </div>
  );
}