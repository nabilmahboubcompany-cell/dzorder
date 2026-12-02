import {
  BarChart3,
  Boxes,
  Megaphone,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Store,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import { Chip } from "@/components/admin/kit";
import { AREA_STATUS } from "@/lib/roadmap";
import { cn } from "@/lib/utils";

const ICONS = {
  store: Store,
  orders: ShoppingBag,
  team: Users,
  inventory: Boxes,
  delivery: Truck,
  finance: Wallet,
  analytics: BarChart3,
  marketing: Megaphone,
  mobile: Smartphone,
  platform: ShieldCheck,
};

function List({ title, items, tone }) {
  return (
    <div>
      <p className="text-[11.5px] font-semibold text-muted-foreground">{title}</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-[12.5px] leading-6 text-foreground/85">
            <span
              className={cn(
                "mt-[9px] h-1 w-1 shrink-0 rounded-full",
                tone === "gap" ? "bg-destructive/60" : "bg-primary/60",
              )}
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AreaCard({ area }) {
  const Icon = ICONS[area.icon] || Store;
  const status = AREA_STATUS[area.status];

  return (
    <article className="rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-paper-3 text-foreground">
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-[15px] font-semibold leading-tight text-foreground">{area.label}</h3>
            <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">{area.reference}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-line-strong px-2.5 py-1 text-[11px] font-medium text-foreground">
            المرحلة {area.phase}
          </span>
          <Chip tone={status.tone}>{status.label}</Chip>
        </div>
      </div>
      <div className="grid gap-5 px-5 py-4 sm:grid-cols-2">
        <List title="ما هو موجود الآن" items={area.current} />
        <List title="ما ينقص" items={area.gap} tone="gap" />
      </div>
    </article>
  );
}