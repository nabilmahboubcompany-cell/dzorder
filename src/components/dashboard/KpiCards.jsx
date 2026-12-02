import { Link } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import Sparkline from "@/components/dashboard/Sparkline";
import { formatMoneyShort, formatNumber } from "@/lib/constants";
import { cn } from "@/lib/utils";

function formatValue(card) {
  if (card.value === null || card.value === undefined) return "—";
  if (card.format === "money") return formatMoneyShort(card.value);
  if (card.format === "percent") return `${card.value}%`;
  return formatNumber(card.value);
}

/** الفارق يُلوَّن حسب اتجاه الأفضل: للربح الأعلى أفضل، وللتكلفة الأقل أفضل. */
function DeltaChip({ delta, better = "up" }) {
  if (delta === null || delta === undefined) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-sm bg-paper-2 px-1.5 py-0.5 text-[12px] font-medium text-muted-foreground">
        <Minus className="h-3 w-3" /> جديد
      </span>
    );
  }

  if (delta === 0) {
    return (
      <span className="num inline-flex items-center gap-0.5 rounded-sm bg-paper-2 px-1.5 py-0.5 text-[12px] font-medium text-muted-foreground">
        <Minus className="h-3 w-3" /> 0%
      </span>
    );
  }

  const up = delta > 0;
  const good = better === "down" ? !up : up;
  return (
    <span
      className={cn(
        "num inline-flex items-center gap-0.5 rounded-sm px-1.5 py-0.5 text-[12px] font-semibold",
        good ? "chip-success" : "chip-danger",
      )}
    >
      {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {Math.abs(delta)}%
    </span>
  );
}

function CardBody({ card }) {
  return (
    <>
      <div className="flex items-start justify-between gap-1.5">
        <p className="text-[13px] font-medium leading-snug text-muted-foreground">{card.label}</p>
        <DeltaChip delta={card.delta} better={card.better} />
      </div>
      <p className="t-kpi mt-3 font-display text-foreground">{formatValue(card)}</p>
      <div className="mt-3 flex items-end justify-between gap-2">
        <p className="text-[12px] leading-tight text-muted-foreground">
          {card.previous === null || card.previous === undefined ? "مقارنة بأمس" : "مقارنة بأمس"}
        </p>
        <Sparkline
          values={card.spark}
          tone={card.delta !== null && card.delta !== undefined && (card.better === "down" ? card.delta > 0 : card.delta < 0) ? "danger" : "primary"}
        />
      </div>
    </>
  );
}

/** شبكة المؤشرات: تسمية، قيمة، فارق، ومخطط سبعة أيام. */
export default function KpiCards({ items = [], className }) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3", className)}>
      {items.map((card) => {
        const base = "dz-3d-card block overflow-hidden rounded-xl border border-border bg-card p-5";
        return card.to ? (
          <Link key={card.key} to={card.to} className={cn(base, "hover:border-line-strong")}>
            <CardBody card={card} />
          </Link>
        ) : (
          <div key={card.key} className={base}>
            <CardBody card={card} />
          </div>
        );
      })}
    </div>
  );
}