import { History, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

const when = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", { timeZone: "UTC", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
};

export default function ThemeVersionList({ versions = [], onRestore, pending }) {
  return (
    <Panel>
      <PanelHeader title="سجل الإصدارات" description="كل حفظ ينشئ إصداراً يمكن استرجاعه" action={<History className="h-4 w-4 text-muted-foreground" />} />
      {versions.length ? (
        <ul className="divide-y divide-border">
          {versions.map((version) => (
            <li key={version.id} className="flex items-start justify-between gap-3 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold text-foreground">{version.label || "إصدار"}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{version.change_summary || "لا تفاصيل"}</p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground/80">
                  {when(version.published_at)}
                  {version.created_by_name ? ` · ${version.created_by_name}` : ""}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 shrink-0 px-2 text-[11px]"
                onClick={() => onRestore(version)}
                disabled={pending}
              >
                {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                استرجاع
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-6 text-center text-[12px] text-muted-foreground">لا إصدارات بعد. أول حفظ سينشئ إصداراً هنا.</p>
      )}
    </Panel>
  );
}