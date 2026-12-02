import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, ScrollText, ShieldAlert } from "lucide-react";
import { listTeamAudit } from "@/lib/team-invite-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const ACTION_LABELS = {
  "team.invite": "دعوة عضو",
  "team.invite_link": "إنشاء رابط دعوة",
  "team.invite_revoke": "إلغاء رابط دعوة",
  "team.join": "انضمام عضو",
  "team.update": "تعديل عضو",
  "team.suspended": "إيقاف عضو",
  "team.active": "تفعيل عضو",
  "team.remove": "إزالة عضو",
  "product.create": "إضافة منتج",
  "product.update": "تعديل منتج",
  "product.duplicate": "نسخ منتج",
  "product.import": "استيراد منتجات",
  "product.bulk_set_active": "تعديل جماعي للحالة",
  "product.bulk_set_price": "تعديل جماعي للسعر",
  "product.bulk_add_tags": "إضافة وسوم جماعية",
  "product.bulk_remove_tags": "إزالة وسوم جماعية",
  "product.bulk_set_category": "نقل جماعي للفئات",
  "template.apply": "تطبيق قالب",
  "template.apply_preset": "تطبيق قالب مخصص",
  "template.save": "حفظ قالب",
  "template.import": "استيراد قالب",
  "template.reset_section": "إعادة ضبط قسم",
};

const severityTone = {
  info: "text-muted-foreground",
  warning: "text-amber-700",
  critical: "text-destructive",
};

const when = (iso) => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("ar-DZ", { timeZone: "Africa/Algiers", dateStyle: "short", timeStyle: "short" });
  } catch {
    return "";
  }
};

export default function TeamAuditPanel() {
  const fetchAudit = useServerFn(listTeamAudit);
  const { data, isLoading } = useQuery({ queryKey: ["team-audit"], queryFn: () => fetchAudit({ data: { limit: 80 } }) });
  const rows = data?.rows || [];

  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 pb-2">
        <ScrollText className="h-4 w-4 text-primary" />
        <CardTitle className="text-[15px]">سجل التدقيق</CardTitle>
        <span className="num ms-auto rounded-full bg-paper-2 px-2 py-0.5 text-[11px] text-muted-foreground">{rows.length}</span>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="grid place-items-center py-8"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
        ) : rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-[12px] text-muted-foreground">لا توجد إجراءات مسجّلة بعد.</p>
        ) : (
          <ul className="max-h-[420px] divide-y divide-border overflow-y-auto">
            {rows.map((row) => (
              <li key={row.id} className="flex items-start gap-2.5 px-4 py-2.5">
                <ShieldAlert className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${severityTone[row.severity] || severityTone.info}`} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-foreground">{row.summary || ACTION_LABELS[row.action] || row.action}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {row.actor_name || "النظام"} · {ACTION_LABELS[row.action] || row.action} · {when(row.created_date)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}