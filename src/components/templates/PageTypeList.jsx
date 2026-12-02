import {
  CheckCircle2,
  CreditCard,
  Home,
  Layers,
  LayoutTemplate,
  Package,
  ScrollText,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  home: Home,
  product: Package,
  category: Layers,
  landing: LayoutTemplate,
  cart: ShoppingCart,
  checkout: CreditCard,
  thank_you: CheckCircle2,
  track: Truck,
  policy: ScrollText,
};

// عمود أنواع الصفحات: أيقونة النوع، عدد قوالبه، والقالب النشط له.
export default function PageTypeList({ types = [], templates = [], selected, onSelect }) {
  return (
    <ul className="p-1.5">
      {types.map((type) => {
        const Icon = ICONS[type.value] || LayoutTemplate;
        const active = templates.find((template) => template.page_type === type.value && template.is_active);
        const count = templates.filter((template) => template.page_type === type.value).length;
        const isSelected = selected === type.value;
        return (
          <li key={type.value}>
            <button
              type="button"
              onClick={() => onSelect(type.value)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-start transition-colors",
                isSelected ? "bg-accent text-accent-foreground" : "hover:bg-paper-2",
              )}
            >
              <span
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-md border",
                  isSelected ? "border-primary/20 bg-card text-foreground" : "border-border bg-card text-muted-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-[12.5px] font-semibold">{type.label}</span>
                  <span className="num text-[10px] text-muted-foreground">{count}</span>
                </span>
                <span className="mt-0.5 block truncate text-[10.5px] text-muted-foreground">
                  {active?.name || "بلا قالب نشط"}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}