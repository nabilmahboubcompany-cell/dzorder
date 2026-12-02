import { Loader2, MessageCircle, Send, SkipForward } from "lucide-react";
import { CHANNEL_LABEL } from "@/lib/marketing";
import { Button } from "@/components/ui/button";

export default function OutboxList({ rows, onSend, onSkip, busyId }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((row) => {
        const busy = busyId === row.id;
        return (
          <li key={row.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{row.customer_name || "زبون"}</p>
                <span className="num text-xs text-muted-foreground" dir="ltr">{row.phone}</span>
                <span className="rounded-full bg-paper-3 px-2 py-0.5 text-[11px] text-muted-foreground">
                  {row.source === "automation" ? `أتمتة · ${row.rule_name}` : `حملة · ${row.campaign_name}`}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-muted-foreground">{row.body}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button size="sm" className="gap-1.5" onClick={() => onSend(row)} disabled={busy}>
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : row.channel === "sms" ? (
                  <MessageCircle className="h-3.5 w-3.5" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                {CHANNEL_LABEL[row.channel] || "إرسال"}
              </Button>
              <Button size="sm" variant="ghost" className="gap-1 text-muted-foreground" onClick={() => onSkip(row)} disabled={busy}>
                <SkipForward className="h-3.5 w-3.5" /> تخطي
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}