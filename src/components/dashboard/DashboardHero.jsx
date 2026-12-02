import { Link } from "@tanstack/react-router";
import { Plus, RefreshCw, ShoppingBag, Sparkles, Truck, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const TILES = [
  { icon: ShoppingBag, className: "p-3", iconClass: "h-5 w-5 text-white/75", delay: "0s" },
  { icon: Truck, className: "p-3.5", iconClass: "h-6 w-6 text-white", delay: "1.2s" },
  { icon: Wallet, className: "p-3", iconClass: "h-5 w-5 text-white/75", delay: "2.1s" },
];

/** شريط ترحيب داكن بعمق ثلاثي الأبعاد: هوية المتجر، الفترة، وإجراءات سريعة. */
export default function DashboardHero({
  firstName,
  storeName,
  periodLabel,
  planLabel,
  onRefresh,
  isFetching,
  canWrite,
}) {
  return (
    <section className="dz-hero-mesh relative overflow-hidden rounded-2xl px-5 py-6 text-white sm:px-8 sm:py-7">
      <div className="dz-hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative flex items-center justify-between gap-6">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/80 backdrop-blur">
            <Sparkles className="h-3 w-3" /> {periodLabel}
          </span>

          <h1 className="mt-3 truncate font-display text-[21px] font-bold leading-tight sm:text-[26px]">
            {firstName ? `مرحباً، ${firstName}` : "لوحة التحكم"}
          </h1>
          <p className="mt-1 truncate text-[12.5px] text-white/60">
            {storeName} · {planLabel}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {canWrite ? (
              <Link
                to="/orders/new"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-4 text-[12.5px] font-semibold text-rail transition-transform duration-240 hover:-translate-y-0.5"
              >
                <Plus className="h-4 w-4" /> طلب جديد
              </Link>
            ) : null}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isFetching}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3.5 text-[12.5px] font-medium text-white/85 backdrop-blur transition-colors hover:bg-white/15 disabled:opacity-60"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
              {isFetching ? "جارٍ التحديث…" : "تحديث الأرقام"}
            </button>
          </div>
        </div>

        <div className="dz-scene hidden shrink-0 md:block" aria-hidden="true">
          <div className="dz-stage flex items-end gap-2.5">
            {TILES.map((tile, index) => (
              <span
                key={index}
                className={cn("dz-float block", index === 1 && "dz-float-slow")}
                style={{ animationDelay: tile.delay }}
              >
                <span
                  className={cn(
                    "dz-tile-3d block rounded-xl border border-white/10 bg-white/[0.08] backdrop-blur",
                    tile.className,
                  )}
                >
                  <tile.icon className={tile.iconClass} strokeWidth={1.6} />
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}