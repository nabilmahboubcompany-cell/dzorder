import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

export default function MissingProfitCard({ alerts = [] }) {
  return (
    <Panel>
      <PanelHeader
        title="ما ينقص هذا الربح"
        description="أرقام ناقصة تجعل الربح المعروض أعلى من الحقيقة"
        action={
          <span
            className={
              alerts.length
                ? "chip-warning inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11px] font-semibold"
                : "chip-success inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11px] font-semibold"
            }
          >
            {alerts.length ? `${alerts.length} تنبيه` : "مكتمل"}
          </span>
        }
      />
      {alerts.length === 0 ? (
        <div className="flex items-center gap-2 px-4 py-4 text-[13px] text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-accent-foreground" />
          كل مكوّنات الربح مسجّلة لهذه الفترة: سلع، توصيل، إعلانات، تكاليف ثابتة وتكاليف لكل طلب.
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {alerts.map((alert) => (
            <li key={alert.key} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-foreground">{alert.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">{alert.detail}</p>
                </div>
              </div>
              {alert.link ? (
                <Link
                  to={alert.link}
                  className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-semibold text-primary hover:underline"
                >
                  إصلاح <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}