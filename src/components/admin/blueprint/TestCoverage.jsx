import { TEST_EVIDENCE, TEST_GAPS } from "@/lib/blueprint/validation";
import { Panel } from "@/components/admin/kit";

export default function TestCoverage() {
  const total = TEST_EVIDENCE.reduce((sum, row) => sum + row.count, 0);

  return (
    <div className="grid gap-2.5 lg:grid-cols-2">
      <Panel className="p-4">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-semibold text-foreground">اختبارات الوحدة</p>
          <span className="num chip-success rounded-full px-2 py-0.5 text-[10.5px]">{total} ناجح · 0 فاشل</span>
        </div>
        <ul className="mt-2 divide-y divide-border">
          {TEST_EVIDENCE.map((row) => (
            <li key={row.file} className="py-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11.5px] font-medium text-foreground" dir="ltr">{row.file}</p>
                <span className="num text-[11px] text-muted-foreground">{row.count}</span>
              </div>
              <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">{row.covers}</p>
            </li>
          ))}
        </ul>
        <p className="mt-2 rounded-md bg-muted/50 px-2.5 py-1.5 text-[10.5px] text-muted-foreground">
          النوع: وحدة فقط (node --test على دوال نقية). لا تكامل ولا نهاية إلى نهاية.
        </p>
      </Panel>

      <Panel className="p-4">
        <p className="text-[12px] font-semibold text-foreground">مسارات حرجة غير مغطاة</p>
        <ul className="mt-2 space-y-1.5">
          {TEST_GAPS.map((gap) => (
            <li key={gap} className="flex gap-2 text-[11.5px] leading-6 text-foreground/75">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-destructive/70" />
              {gap}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}