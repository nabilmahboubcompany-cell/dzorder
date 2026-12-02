import { LayoutTemplate } from "lucide-react";
import SectionsRenderer from "@/components/shop/sections/SectionsRenderer";
import { sectionDefinition } from "@/lib/theme-sections";
import { storeDir, storeT } from "@/lib/storefront-i18n";
import { themeStyle } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// معاينة حيّة: كل قسم يُعرض بمكوّنه الحقيقي، والضغط عليه يفتح إعداداته.
export default function BuilderCanvas({
  sections = [],
  surface = "home",
  ctx = {},
  store,
  products,
  categories,
  testimonials,
  theme,
  device = "desktop",
  selectedId,
  onSelect,
}) {
  const t = storeT(store);

  return (
    <div
      dir={storeDir(store)}
      style={themeStyle(theme)}
      className={cn(
        "mx-auto overflow-hidden rounded-lg border border-border bg-white transition-all duration-300",
        device === "mobile" ? "max-w-[380px]" : "w-full",
      )}
    >
      {sections.length === 0 ? (
        <div className="grid place-items-center gap-2 px-6 py-20 text-center text-[12px] text-muted-foreground">
          <LayoutTemplate className="h-6 w-6 opacity-40" />
          أضف قسماً من قائمة الأقسام لتظهر المعاينة.
        </div>
      ) : (
        sections.map((section) => {
          const definition = sectionDefinition(section.type);
          if (!definition || section.hidden) return null;
          const active = section.id === selectedId;
          return (
            <div
              key={section.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelect?.(section.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") onSelect?.(section.id);
              }}
              className={cn(
                "relative cursor-pointer outline-none transition-shadow",
                active ? "ring-2 ring-inset ring-primary" : "hover:ring-1 hover:ring-inset hover:ring-primary/40",
              )}
            >
              <span
                className={cn(
                  "pointer-events-none absolute end-2 top-2 z-10 rounded-full bg-ink/85 px-2 py-0.5 text-[9.5px] font-semibold text-white transition-opacity",
                  active ? "opacity-100" : "opacity-0",
                )}
              >
                {definition.label}
              </span>
              <SectionsRenderer
                sections={[section]}
                surface={surface}
                ctx={ctx}
                store={store}
                products={products}
                categories={categories}
                testimonials={testimonials}
                theme={theme}
                t={t}
                onAdd={() => {}}
              />
            </div>
          );
        })
      )}
    </div>
  );
}