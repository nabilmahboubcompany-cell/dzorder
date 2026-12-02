import { sectionTitle } from "@/lib/theme-catalog";

// معاينة ترتيب المقاطع في القالب: شرائح مرقّمة بأسماء المقاطع.
export default function TemplateSectionsPreview({ sections = [], compact = false }) {
  if (!sections.length) {
    return (
      <p className="rounded-md border border-dashed border-line-strong px-3 py-4 text-center text-[11px] text-muted-foreground">
        لا مقاطع في هذا القالب.
      </p>
    );
  }
  return (
    <ol className={compact ? "space-y-1" : "space-y-1.5"}>
      {sections.map((section, index) => (
        <li key={section.id || `${section.type}-${index}`} className="flex items-center gap-2">
          <span className="num grid h-4 w-4 shrink-0 place-items-center rounded bg-paper-3 text-[9px] font-bold text-muted-foreground">
            {index + 1}
          </span>
          <span className="flex-1 truncate rounded border border-border bg-paper-2/60 px-2 py-1 text-[11px] text-foreground">
            {sectionTitle(section.type)}
          </span>
        </li>
      ))}
    </ol>
  );
}