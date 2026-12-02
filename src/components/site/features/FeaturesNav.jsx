import { FEATURE_MODULES } from "@/lib/feature-modules";

/** شريط تنقّل لاصق بين وحدات الصفحة — تمرير أفقي على الهاتف والتابلت. */
export default function FeaturesNav() {
  return (
    <div className="sticky top-[72px] z-40 border-b border-border bg-background/90 backdrop-blur-xl">
      <nav aria-label="وحدات المنصة" className="container-page scrollbar-thin flex gap-1 overflow-x-auto py-2.5">
        {FEATURE_MODULES.map((module) => (
          <a
            key={module.key}
            href={`#${module.key}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:border-line-strong hover:text-foreground"
          >
            <module.icon className="h-3.5 w-3.5 text-primary" strokeWidth={1.9} />
            {module.title}
          </a>
        ))}
      </nav>
    </div>
  );
}