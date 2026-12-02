import { Megaphone, Trash2 } from "lucide-react";
import { AUDIENCE_LABEL, CHANNEL_LABEL } from "@/lib/marketing";
import { formatDate } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function CampaignCard({ campaign, onDelete, deleting }) {
  const total = campaign.recipients_count || 0;
  const sent = campaign.sent_count || 0;
  const percent = total ? Math.min(100, Math.round((sent / total) * 100)) : 0;

  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 shrink-0 text-primary" />
            <p className="truncate font-medium">{campaign.name}</p>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {CHANNEL_LABEL[campaign.channel] || campaign.channel} · {AUDIENCE_LABEL[campaign.audience] || campaign.audience}
            {campaign.wilaya_code ? ` · ولاية ${campaign.wilaya_code}` : ""}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(campaign.id)}
          disabled={deleting}
          aria-label="حذف الحملة"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-3">
        <div className={cn("h-full rounded-full bg-primary transition-all")} style={{ width: `${percent}%` }} />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="num">{sent} / {total} أُرسلت</span>
        <span className="num">{campaign.converted} طلب من الحملة</span>
        <span>{formatDate(campaign.created_date)}</span>
      </div>
    </div>
  );
}