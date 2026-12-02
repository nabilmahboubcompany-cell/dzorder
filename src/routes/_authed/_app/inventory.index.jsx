import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeftRight, Boxes, ClipboardList, Download, Loader2, PackageX, Search, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getInventory, setInventoryTracking } from "@/lib/inventory-fns";
import { Switch } from "@/components/ui/switch";
import {
  MOVEMENT_TYPES,
  downloadCsv,
  formatMoney,
  formatNumber,
  movementLabel,
} from "@/lib/constants";
import { EmptyState, PageHeader, Panel } from "@/components/dashboard/ui";
import KpiRow from "@/components/dashboard/KpiRow";
import InventoryTable from "@/components/inventory/InventoryTable";
import MovementList from "@/components/inventory/MovementList";
import AdjustStockDialog from "@/components/inventory/AdjustStockDialog";
import TransferStockDialog from "@/components/inventory/TransferStockDialog";
import ItemHistoryDialog from "@/components/inventory/ItemHistoryDialog";
import ReorderPanel from "@/components/inventory/ReorderPanel";
import StockAlertsPanel from "@/components/inventory/StockAlertsPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/_app/inventory/")({
  component: InventoryPage,
});

const STOCK_FILTERS = [
  { value: "all", label: "كل المنتجات" },
  { value: "low", label: "مخزون منخفض" },
  { value: "out", label: "نفد المخزون" },
  { value: "reorder", label: "يحتاج إعادة طلب" },
  { value: "stopped", label: "متوقف" },
  { value: "reserved", label: "محجوز بطلبات" },
];

function InventoryPage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [movementType, setMovementType] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [target, setTarget] = useState(null);
  const [preset, setPreset] = useState(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [savingTracking, setSavingTracking] = useState(false);
  const queryClient = useQueryClient();
  const toggleTracking = useServerFn(setInventoryTracking);

  const { data, isLoading } = useQuery({
    queryKey: ["inventory", store?.id],
    enabled: !!store?.id,
    queryFn: () => getInventory({ data: {} }),
  });

  const products = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.products ?? []).filter((product) => {
      if (term) {
        const haystack = [product.name, product.sku, product.category_name].join(" ").toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      if (product.track_inventory === false) return stockFilter === "all" || stockFilter === "stopped";
      if (stockFilter === "low") return product.stock_quantity > 0 && product.stock_quantity <= product.threshold;
      if (stockFilter === "out") return product.stock_quantity <= 0;
      if (stockFilter === "reorder") return product.available <= product.threshold;
      if (stockFilter === "stopped") return product.is_active === false;
      if (stockFilter === "reserved") return (product.reserved || 0) > 0;
      return true;
    });
  }, [data, search, stockFilter]);

  const movements = useMemo(
    () =>
      (data?.movements ?? []).filter((movement) => movementType === "all" || movement.type === movementType),
    [data, movementType],
  );

  const openAdjust = (product, variant, options = {}) => {
    setTarget({ product, variant });
    setPreset(options);
    setDialogOpen(true);
  };

  const openHistory = (product, variant) => {
    setTarget({ product, variant });
    setHistoryOpen(true);
  };

  const receive = (item) => {
    const product = (data?.products ?? []).find((row) => row.id === item.product_id);
    if (!product) return;
    const variant = item.variant_id ? product.variants.find((row) => row.id === item.variant_id) : null;
    openAdjust(product, variant || null, {
      type: "in",
      quantity: item.suggested,
      unit_cost: item.unit_cost || "",
      reason: "إعادة طلب",
    });
  };

  const tracking = data?.inventory_tracking_enabled !== false;

  const changeTracking = async (enabled) => {
    setSavingTracking(true);
    try {
      await toggleTracking({ data: { enabled } });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["inventory"] }),
        queryClient.invalidateQueries({ queryKey: ["workspace"] }),
      ]);
      toast.success(enabled ? "تم تفعيل العمل بالمخزون" : "تم إيقاف العمل بالمخزون");
    } catch {
      toast.error("تعذر تغيير إعداد المخزون");
    } finally {
      setSavingTracking(false);
    }
  };

  const exportInventory = () =>
    downloadCsv(
      `inventory-${new Date().toISOString().slice(0, 10)}.csv`,
      products.map((product) => [
        product.name,
        product.sku,
        product.category_name,
        product.stock_quantity,
        product.reserved,
        product.available,
        product.threshold,
        product.damaged,
        ...(data.can_read_finance ? [product.cost_price, product.price, product.cost_price * product.stock_quantity] : []),
      ]),
      [
        "المنتج",
        "الرمز",
        "الفئة",
        "الرصيد",
        "المحجوز",
        "المتاح",
        "الحد الأدنى",
        "التالف",
        ...(data.can_read_finance ? ["متوسط التكلفة", "سعر البيع", "قيمة المخزون"] : []),
      ],
    );

  const exportMovements = () =>
    downloadCsv(
      `stock-movements-${new Date().toISOString().slice(0, 10)}.csv`,
      movements.map((movement) => [
        movement.product_name,
        movement.variant_label,
        movementLabel(movement.type),
        movement.quantity,
        movement.stock_before,
        movement.stock_after,
        movement.reason,
        movement.order_number || movement.transfer_ref || "",
        movement.created_by_name,
        movement.created_date,
      ]),
      ["المنتج", "الخيار", "نوع الحركة", "الكمية", "قبل", "بعد", "السبب", "المرجع", "المستخدم", "التاريخ"],
    );

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!data) {
    return <EmptyState icon={Boxes} title="أنشئ متجرك أولاً" description="المخزون مرتبط بمتجرك." />;
  }

  return (
    <div>
      <PageHeader
        title="المخزون"
        description={`${formatNumber(data.stats.skus)} منتج — ${formatNumber(data.stats.units)} وحدة في المخزون${
          data.stats.untracked ? ` — ${formatNumber(data.stats.untracked)} منتج بدون تتبع` : ""
        }`}
        action={
          <>
            <Button
              variant="outline"
              asChild
              className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium hover:bg-paper-2"
            >
              <Link to="/inventory/counts">
                <ClipboardList className="h-4 w-4" /> الجرد
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => setTransferOpen(true)}
              className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium hover:bg-paper-2"
            >
              <ArrowLeftRight className="h-4 w-4" /> تحويل
            </Button>
            <Button
              variant="outline"
              onClick={exportMovements}
              className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium hover:bg-paper-2"
            >
              <Download className="h-4 w-4" /> سجل الحركات
            </Button>
            <Button
              onClick={exportInventory}
              className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
            >
              <Download className="h-4 w-4" /> تصدير المخزون
            </Button>
          </>
        }
      />

      <Panel className="mb-3 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-foreground">العمل بالمخزون</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
            {tracking
              ? "تأكيد الطلب يخصم الكمية من الرصيد، والإلغاء يعيدها. لا يمكن بيع كمية غير موجودة."
              : "البيع بدون تتبع رصيد: لا خصم عند التأكيد، ولا منع للطلب بسبب المخزون."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {savingTracking ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : null}
          <Switch checked={tracking} disabled={savingTracking} onCheckedChange={changeTracking} />
        </div>
      </Panel>

      <KpiRow
        items={[
          {
            label: "وحدات في المخزون",
            value: formatNumber(data.stats.units),
            hint: `${formatNumber(data.stats.skus)} منتج`,
          },
          { label: "متاح للبيع", value: formatNumber(data.stats.available) },
          { label: "محجوز بطلبات", value: formatNumber(data.stats.reserved) },
          { label: "مخزون منخفض", value: formatNumber(data.stats.low), hint: "حسب حد كل صنف" },
        ]}
      />

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "نفد المخزون", value: formatNumber(data.stats.out), icon: PackageX },
          { label: "كميات تالفة", value: formatNumber(data.stats.damaged), icon: PackageX },
          ...(data.can_read_finance ? [
            { label: "قيمة المخزون (متوسط مرجح)", value: formatMoney(data.stats.value), icon: Wallet },
            { label: "قيمة البيع المتوقعة", value: formatMoney(data.stats.retailValue), icon: Wallet },
          ] : []),
        ].map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
            <span className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
              <item.icon className="h-3.5 w-3.5" strokeWidth={1.75} /> {item.label}
            </span>
            <span className="num font-display text-[15px] font-bold text-foreground">{item.value}</span>
          </div>
        ))}
      </div>

      <StockAlertsPanel
        products={data.products ?? []}
        movements={data.movements ?? []}
        alerts={data.alerts ?? []}
        tracking={tracking}
      />

      <ReorderPanel items={data.reorder ?? []} onReceive={receive} />

      <Panel className="mt-3 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <h2 className="font-display text-[15px] font-semibold text-foreground">الأصناف والخيارات</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="بحث بالاسم أو الرمز"
                className="h-9 w-52 pr-9"
              />
            </div>
            <Select value={stockFilter} onValueChange={setStockFilter}>
              <SelectTrigger className="h-9 w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STOCK_FILTERS.map((filter) => (
                  <SelectItem key={filter.value} value={filter.value}>
                    {filter.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {products.length === 0 ? (
          <EmptyState icon={Boxes} title="لا توجد منتجات مطابقة" description="أضف منتجات من صفحة المنتجات." />
        ) : (
          <InventoryTable
            products={products}
            onAdjust={openAdjust}
            onHistory={openHistory}
            canReadFinance={data.can_read_finance}
          />
        )}
      </Panel>

      <Panel className="mt-3 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <h2 className="font-display text-[15px] font-semibold text-foreground">سجل حركات المخزون</h2>
          <Select value={movementType} onValueChange={setMovementType}>
            <SelectTrigger className="h-9 w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحركات</SelectItem>
              {MOVEMENT_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <MovementList movements={movements} />
      </Panel>

      <AdjustStockDialog open={dialogOpen} onOpenChange={setDialogOpen} target={target} preset={preset} />
      <TransferStockDialog open={transferOpen} onOpenChange={setTransferOpen} products={data.products} />
      <ItemHistoryDialog open={historyOpen} onOpenChange={setHistoryOpen} target={target} />
    </div>
  );
}