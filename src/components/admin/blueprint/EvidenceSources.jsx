import { COMPETITOR_EVIDENCE, MATRIX_CORRECTIONS } from "@/lib/blueprint/validation";
import { Panel } from "@/components/admin/kit";

export default function EvidenceSources() {
  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 lg:grid-cols-2">
        {COMPETITOR_EVIDENCE.map((platform) => (
          <Panel key={platform.name} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-foreground">{platform.name}</p>
                <a
                  href={platform.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-0.5 block truncate text-[10.5px] text-primary hover:underline"
                  dir="ltr"
                >
                  {platform.url}
                </a>
              </div>
              <span className="chip-success shrink-0 rounded-full px-2 py-0.5 text-[10.5px]">
                {platform.status} · {platform.confirmed}
              </span>
            </div>
            <p className="mt-2 text-[10.5px] font-semibold text-muted-foreground">الأقسام المفحوصة</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {platform.sections.map((section) => (
                <span key={section} className="rounded border border-border bg-muted/40 px-1.5 py-0.5 text-[10px] text-foreground/70">
                  {section}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[10.5px] leading-5 text-muted-foreground">{platform.limit}</p>
          </Panel>
        ))}
      </div>

      <Panel className="p-4">
        <p className="text-[11.5px] font-semibold text-muted-foreground">خلايا صُحّحت في المصفوفة</p>
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          {MATRIX_CORRECTIONS.map((row) => (
            <li key={`${row.row}-${row.platform}`} className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-foreground/75">
              <span className="font-medium text-foreground">{row.platform}</span>
              <span>· {row.row}:</span>
              <span className="text-muted-foreground line-through">{row.was}</span>
              <span className="text-destructive">← {row.now}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}