import { INTEGRATION_STATE, INTEGRATIONS } from "@/lib/blueprint/integrations";
import StatusChip from "@/components/admin/blueprint/StatusChip";

const DIRECTION = { "خارج": "صادر", "وارد": "وارد", "ثنائي": "ثنائي", "داخلي": "داخلي" };

export default function IntegrationTable() {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-right text-[12px]">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
              <th className="px-3 py-2.5 font-medium">التكامل</th>
              <th className="px-3 py-2.5 font-medium">الغرض</th>
              <th className="px-3 py-2.5 font-medium">الحالة</th>
              <th className="px-3 py-2.5 font-medium">الاعتماد</th>
              <th className="px-3 py-2.5 font-medium">الاتجاه</th>
              <th className="px-3 py-2.5 font-medium">عند الفشل</th>
              <th className="px-3 py-2.5 font-medium">المرحلة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {INTEGRATIONS.map((row) => {
              const state = INTEGRATION_STATE[row.state];
              return (
                <tr key={row.name} className="align-top">
                  <td className="px-3 py-3">
                    <p className="font-medium text-foreground">{row.name}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">{row.category}</p>
                  </td>
                  <td className="px-3 py-3 text-foreground/75">{row.purpose}</td>
                  <td className="px-3 py-3"><StatusChip tone={state.tone}>{state.label}</StatusChip></td>
                  <td className="px-3 py-3 text-foreground/70">{row.auth}</td>
                  <td className="px-3 py-3 text-foreground/70">{DIRECTION[row.direction] || row.direction}</td>
                  <td className="px-3 py-3 text-foreground/70">{row.failure}</td>
                  <td className="num px-3 py-3 text-muted-foreground">{row.phase}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}