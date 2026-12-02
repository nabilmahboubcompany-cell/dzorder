import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, RefreshCw, Search, Store } from "lucide-react";
import {
  barcodeLookup,
  getPosWorkspace,
  posCheckout,
  posCloseSession,
  posOpenSession,
  posVoidSale,
  searchPosProducts,
} from "@/lib/pos-fns";
import { formatMoney } from "@/lib/constants";
import { playScanTone } from "@/lib/pos-sound";
import { EmptyState, PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import BarcodeInput from "@/components/pos/BarcodeInput";
import PosProductGrid from "@/components/pos/PosProductGrid";
import PosCart from "@/components/pos/PosCart";
import PosPayment from "@/components/pos/PosPayment";
import PosReceipt from "@/components/pos/PosReceipt";
import PosCloseSession from "@/components/pos/PosCloseSession";
import PosSessionStart from "@/components/pos/PosSessionStart";

const lineKey = (productId, variantId) => `${productId}:${variantId || "base"}`;

export default function PosTerminal() {
  const queryClient = useQueryClient();
  const fetchWorkspace = useServerFn(getPosWorkspace);
  const searchProducts = useServerFn(searchPosProducts);
  const openSession = useServerFn(posOpenSession);
  const checkout = useServerFn(posCheckout);
  const voidSale = useServerFn(posVoidSale);
  const closeSession = useServerFn(posCloseSession);
  const lookup = useServerFn(barcodeLookup);

  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [method, setMethod] = useState("cash");
  const [paid, setPaid] = useState(0);
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [code, setCode] = useState("");
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");
  const [allowOversell, setAllowOversell] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [pendingVariants, setPendingVariants] = useState(null);
  const idempotencyRef = useRef("");

  const workspaceQuery = useQuery({ queryKey: ["pos-workspace"], queryFn: () => fetchWorkspace() });
  const data = workspaceQuery.data;
  const store = data?.store || null;
  const session = data?.session || null;
  const permissions = data?.permissions || { sell: false, discount: false, void: false, close: false };

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(term.trim()), 250);
    return () => clearTimeout(timer);
  }, [term]);

  const searchQuery = useQuery({
    queryKey: ["pos-products", debounced],
    queryFn: () => searchProducts({ data: { term: debounced } }),
    enabled: !!store && debounced.length > 0,
  });

  const products = debounced ? searchQuery.data || [] : data?.products || [];

  const subtotal = cart.reduce((sum, line) => sum + line.unit_price * line.qty, 0);
  const total = Math.max(0, subtotal - discount);
  const change = method === "cash" ? Math.max(0, paid - total) : 0;
  const overStock = cart
    .filter((line) => line.track_inventory && line.qty > line.stock)
    .map((line) => `${line.name}: ${line.stock}`);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["pos-workspace"] });

  const openMutation = useMutation({
    mutationFn: (payload) => openSession({ data: payload }),
    onSuccess: () => {
      toast.success("تم بدء الجلسة");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر بدء الجلسة"),
  });

  const checkoutMutation = useMutation({
    mutationFn: (payload) => checkout({ data: payload }),
    onSuccess: (result) => {
      playScanTone("ok");
      setReceipt(result);
      setCart([]);
      setDiscount(0);
      setPaid(0);
      setPhone("");
      setNotes("");
      setAllowOversell(false);
      setPendingVariants(null);
      idempotencyRef.current = "";
      refresh();
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast.success(`تم حفظ البيع ${result.sale.receipt_no}`);
    },
    onError: (error) => {
      playScanTone("fail");
      toast.error(error?.message || "تعذّر إتمام البيع");
    },
  });

  const voidMutation = useMutation({
    mutationFn: (payload) => voidSale({ data: payload }),
    onSuccess: () => {
      toast.success("تم إلغاء البيع");
      setReceipt((current) => (current ? { ...current, sale: { ...current.sale, status: "voided" } } : current));
      refresh();
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (error) => toast.error(error?.message || "تعذّر إلغاء البيع"),
  });

  const closeMutation = useMutation({
    mutationFn: (cashCounted) => closeSession({ data: { session_id: session.id, cash_counted: cashCounted } }),
    onSuccess: (closed) => {
      toast.success(`تم إغلاق الجلسة · فرق نقدي ${formatMoney(closed.difference)}`);
      setReceipt(null);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر إغلاق الجلسة"),
  });

  const addProduct = (product, variant) => {
    if (!product) return;
    const key = lineKey(product.id, variant?.id);
    const unitPrice = variant?.has_price ? variant.price : product.price;
    const stock = variant ? variant.stock_quantity : product.stock_quantity;
    setCart((current) => {
      const existing = current.find((line) => line.key === key);
      if (existing) {
        return current.map((line) => (line.key === key ? { ...line, qty: line.qty + 1 } : line));
      }
      return [
        ...current,
        {
          key,
          product_id: product.id,
          variant_id: variant?.id || "",
          name: product.name,
          variant_label: variant?.label || "",
          unit_price: unitPrice,
          qty: 1,
          stock,
          track_inventory: product.track_inventory !== false,
        },
      ];
    });
    playScanTone("ok");
    setPendingVariants(null);
  };

  const handleCode = async (value) => {
    if (!permissions.sell) return;
    try {
      const result = await lookup({ data: { code: value } });
      setCode("");
      if (!result?.found) {
        playScanTone("fail");
        toast.error(result?.message || "لم يُعثر على المنتج");
        return;
      }
      if (result.product?.has_variants && !result.variant) {
        setPendingVariants({ product: result.product, variants: result.variants || [] });
        return;
      }
      addProduct(result.product, result.variant);
    } catch (error) {
      playScanTone("fail");
      toast.error(error?.message || "لم يُعثر على المنتج");
    }
  };

  const handleQty = (key, qty) => {
    setCart((current) =>
      qty <= 0
        ? current.filter((line) => line.key !== key)
        : current.map((line) => (line.key === key ? { ...line, qty: Math.min(999, qty) } : line)),
    );
  };

  const handlePay = () => {
    if (!session) return;
    idempotencyRef.current ||= `pos-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    checkoutMutation.mutate({
      session_id: session.id,
      method,
      lines: cart.map((line) => ({
        product_id: line.product_id,
        variant_id: line.variant_id || null,
        qty: line.qty,
      })),
      discount,
      paid: method === "cash" ? paid : 0,
      customer_phone: phone,
      notes,
      idempotency_key: idempotencyRef.current,
      allow_oversell: allowOversell,
    });
  };

  if (workspaceQuery.isLoading) {
    return (
      <div>
        <PageHeader title="نقطة البيع" description="بيع مباشر من المتجر مع خصم المخزون وقيد مالي تلقائي." />
        <div className="grid gap-3 lg:grid-cols-[1fr_360px]">
          <div className="shimmer h-[320px] rounded-lg" />
          <div className="shimmer h-[320px] rounded-lg" />
        </div>
      </div>
    );
  }

  if (workspaceQuery.isError) {
    return (
      <div>
        <PageHeader title="نقطة البيع" />
        <EmptyState
          icon={RefreshCw}
          title="تعذّر تحميل نقطة البيع"
          description="أعد المحاولة بعد لحظات."
          action={
            <Button type="button" variant="outline" onClick={() => workspaceQuery.refetch()}>
              إعادة المحاولة
            </Button>
          }
        />
      </div>
    );
  }

  if (!store) {
    return (
      <div>
        <PageHeader title="نقطة البيع" />
        <EmptyState
          icon={Store}
          title="لا يوجد متجر مرتبط بحسابك"
          description="أنشئ متجرك أولاً لتشغيل نقطة البيع."
        />
      </div>
    );
  }

  if (!session) {
    return (
      <div>
        <PageHeader title="نقطة البيع" description="ابدأ جلسة لتربط البيع بالمخزن والمحفظة." />
        <div className="mx-auto max-w-lg">
          <PosSessionStart
            locations={data.locations || []}
            wallets={data.wallets || []}
            canSell={permissions.sell}
            isPending={openMutation.isPending}
            onStart={(payload) => openMutation.mutate(payload)}
          />
        </div>
      </div>
    );
  }

  const locationName = (data.locations || []).find((item) => item.id === session.stock_location_id)?.name || "";
  const walletName = (data.wallets || []).find((item) => item.id === session.wallet_id)?.name || "";

  return (
    <div className="space-y-3">
      <PageHeader
        title="نقطة البيع"
        description="بيع مباشر من المتجر مع خصم المخزون وقيد مالي تلقائي."
        action={
          <span className="num rounded-full bg-paper-2 px-3 py-1 text-[11.5px] font-medium text-muted-foreground">
            {session.sales_count || 0} عملية · {formatMoney(session.total || 0)}
          </span>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
        <span className="chip-neutral rounded-full px-2.5 py-1">المخزون: {locationName || "بدون"}</span>
        <span className="chip-neutral rounded-full px-2.5 py-1">المحافظ: {walletName || "بدون"}</span>
        <span className="chip-info rounded-full px-2.5 py-1">النقد المتوقع {formatMoney(session.cash_expected || 0)}</span>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          <Panel className="p-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <BarcodeInput
                className="flex-1"
                value={code}
                onChange={setCode}
                onSubmit={handleCode}
                disabled={!permissions.sell}
              />
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-muted-foreground" />
                <Input
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  placeholder="بحث"
                  className="h-11 ps-9 text-[13px]"
                />
              </div>
              <Button type="button" variant="outline" className="h-11" onClick={() => setTerm("")}>
                تصفح
              </Button>
            </div>

            {pendingVariants ? (
              <div className="mt-2 rounded-md border border-border bg-paper-2 p-2">
                <p className="mb-1.5 text-[11.5px] font-medium text-foreground">
                  اختر خيار «{pendingVariants.product?.name}»
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {pendingVariants.variants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => addProduct(pendingVariants.product, variant)}
                      className="rounded-md border border-border bg-card px-2 py-1 text-[11px] text-foreground"
                    >
                      {variant.label || "خيار"}
                      <span className="num ms-1 text-muted-foreground">{variant.stock_quantity}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </Panel>

          {receipt ? (
            <Panel>
              <PanelHeader title="الإيصال" description="طباعة 80mm أو إلغاء البيع" />
              <div className="p-3">
                <PosReceipt
                  store={store}
                  sale={receipt.sale}
                  lines={receipt.lines || []}
                  canVoid={permissions.void}
                  voiding={voidMutation.isPending}
                  onVoid={(reason) =>
                    voidMutation.mutateAsync({ sale_id: receipt.sale.id, reason }).catch(() => null)
                  }
                  onNewSale={() => setReceipt(null)}
                />
              </div>
            </Panel>
          ) : null}

          <PosProductGrid
            products={products}
            onPick={addProduct}
            loading={debounced.length > 0 && searchQuery.isLoading}
            disabled={!permissions.sell}
          />
        </div>

        <div className="space-y-3 lg:sticky lg:top-4 lg:self-start">
          <PosCart
            lines={cart}
            subtotal={subtotal}
            discount={discount}
            total={total}
            onQty={handleQty}
            onRemove={(key) => setCart((current) => current.filter((line) => line.key !== key))}
            onDiscount={setDiscount}
            canSell={permissions.sell}
            canDiscount={permissions.discount}
          />

          <PosPayment
            total={total}
            method={method}
            onMethod={(value) => {
              setMethod(value);
              setPaid(value === "cash" ? paid : 0);
            }}
            paid={paid}
            onPaid={setPaid}
            change={change}
            phone={phone}
            onPhone={setPhone}
            notes={notes}
            onNotes={setNotes}
            onSubmit={handlePay}
            isPending={checkoutMutation.isPending}
            canSell={permissions.sell}
            hasLines={cart.length > 0}
            overStock={overStock}
            allowOversell={allowOversell}
            onAllowOversell={setAllowOversell}
          />

          <PosCloseSession
            session={session}
            canClose={permissions.close}
            isPending={closeMutation.isPending}
            onClose={(cashCounted) => closeMutation.mutate(cashCounted)}
          />
        </div>
      </div>

      {checkoutMutation.isPending ? (
        <p className="flex items-center justify-center gap-2 text-[11.5px] text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          جارٍ حفظ البيع…
        </p>
      ) : null}
    </div>
  );
}