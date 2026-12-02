import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import SectionThumb from "@/components/studio/SectionThumb";
import { cn } from "@/lib/utils";

// مكتبة الأقسام: جاهزة أو فارغة، مع بحث وفئات.
const CATEGORIES = [
  {
    key: "persuasion",
    label: "إقناع",
    types: ["countdown", "urgency", "whatsapp_cta", "cod_notice", "trust", "cta", "recent_sales", "sticky_buy"],
  },
  {
    key: "content",
    label: "محتوى",
    types: [
      "text",
      "columns_text",
      "media_text",
      "image_text_alt",
      "story",
      "tabs",
      "specs",
      "size_guide",
      "gallery",
      "video",
      "logos",
      "divider",
      "before_after",
      "stats",
      "marquee",
      "faq",
    ],
  },
  {
    key: "products",
    label: "منتجات",
    types: ["products", "bestsellers", "categories", "bundles", "bundle_picker", "quantity_prices", "related", "buy"],
  },
  {
    key: "social",
    label: "اجتماعي",
    types: ["testimonials", "testimonial_carousel", "reviews", "reviews_wall", "ugc", "social_follow", "newsletter"],
  },
  {
    key: "form",
    label: "نموذج",
    types: ["order_form", "buy", "shipping_calc"],
  },
];

export default function SectionLibrary({ open, onOpenChange, definitions, used, onAdd, store, products, categories, theme, ctx, t }) {
  const [mode, setMode] = useState("ready");
  const [active, setActive] = useState("persuasion");
  const [term, setTerm] = useState("");

  const grouped = useMemo(() => {
    const known = new Set(CATEGORIES.flatMap((category) => category.types));
    const list = CATEGORIES.map((category) => ({
      ...category,
      items: definitions.filter((definition) => category.types.includes(definition.type)),
    }));
    const rest = definitions.filter((definition) => !known.has(definition.type));
    if (rest.length) list.push({ key: "more", label: "أخرى", items: rest });
    return list.filter((category) => category.items.length);
  }, [definitions]);

  const current = grouped.find((category) => category.key === active) || grouped[0];
  const search = term.trim().toLowerCase();
  const items = (search ? definitions : current?.items || []).filter(
    (definition) =>
      !search ||
      definition.label.toLowerCase().includes(search) ||
      String(definition.description || "").toLowerCase().includes(search),
  );

  const add = (type) => {
    onAdd(type, mode);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>مكتبة الأقسام</DialogTitle>
          <DialogDescription>
            أضف قسماً جاهزاً بمحتوى نموذجي، أو قسماً فارغاً تبنيه بنفسك. كل معاينة من متجرك الحقيقي.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border border-border bg-paper-2 p-0.5">
            {[
              { value: "ready", label: "جاهزة" },
              { value: "blank", label: "فارغ" },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setMode(tab.value)}
                className={cn(
                  "rounded px-3 py-1 text-[11.5px] font-semibold transition-colors",
                  mode === tab.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="ابحث عن قسم…"
              className="h-8 ps-8 text-[11.5px]"
            />
          </div>
        </div>

        {!search ? (
          <div className="flex flex-wrap gap-1.5">
            {grouped.map((category) => (
              <button
                key={category.key}
                type="button"
                onClick={() => setActive(category.key)}
                className={cn(
                  "rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
                  current?.key === category.key
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {category.label}
                <span className="num ms-1 opacity-60">{category.items.length}</span>
              </button>
            ))}
          </div>
        ) : null}

        <div className="grid max-h-[60vh] gap-3 overflow-y-auto pe-1 sm:grid-cols-2 lg:grid-cols-3">
          {items.length === 0 ? (
            <p className="col-span-full rounded-md border border-dashed border-line-strong px-3 py-8 text-center text-[11.5px] text-muted-foreground">
              لا يوجد قسم بهذا الاسم.
            </p>
          ) : null}
          {items.map((definition) => (
            <div key={`${definition.type}-${mode}`} className="rounded-lg border border-border bg-card p-2">
              {mode === "ready" ? (
                <SectionThumb
                  type={definition.type}
                  store={store}
                  products={products}
                  categories={categories}
                  theme={theme}
                  ctx={ctx}
                  t={t}
                />
              ) : (
                <div className="grid h-24 place-items-center rounded-md border border-dashed border-line-strong bg-paper-2/60">
                  <span className="text-[10.5px] font-medium text-muted-foreground">قسم فارغ — بلا نصوص</span>
                </div>
              )}
              <div className="mt-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold text-foreground">{definition.label}</p>
                  <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-relaxed text-muted-foreground">
                    {definition.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => add(definition.type)}
                  aria-label={`إضافة ${definition.label}`}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground hover:bg-primary hover:text-primary-foreground"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              {used.includes(definition.type) ? (
                <span className="mt-1 inline-block rounded-full bg-paper-2 px-1.5 py-0.5 text-[9.5px] text-muted-foreground">
                  مضاف مسبقاً
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}