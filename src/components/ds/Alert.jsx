import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  info: { box: "border-brand-200 bg-brand-50 text-brand-800", icon: Info, iconColor: "text-brand-600" },
  success: { box: "border-success-200 bg-success-50 text-success-800", icon: CheckCircle2, iconColor: "text-success-600" },
  warning: { box: "border-warning-200 bg-warning-50 text-warning-800", icon: AlertTriangle, iconColor: "text-warning-600" },
  danger: { box: "border-danger-200 bg-danger-50 text-danger-800", icon: XCircle, iconColor: "text-danger-600" },
};

export default function Alert({ tone = "info", title, children, className, action }) {
  const meta = TONES[tone] || TONES.info;
  const Icon = meta.icon;
  return (
    <div role="status" className={cn("flex items-start gap-3 rounded-[10px] border px-3.5 py-3", meta.box, className)}>
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", meta.iconColor)} strokeWidth={1.9} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title ? <p className="text-[13px] font-semibold">{title}</p> : null}
        {children ? <div className="mt-0.5 text-[12.5px] leading-relaxed opacity-90">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}