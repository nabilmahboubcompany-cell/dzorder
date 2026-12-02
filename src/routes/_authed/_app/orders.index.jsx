import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, LayoutGrid, List, Loader2, Plus, Search, ShoppingBag, UserRound } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useWorkspace } from "@/hooks/useWorkspace";
import { listSellerOrders, bulkUpdateOrderStatus, assignOrders } from "@/lib/orders-fns";
import { getTeam } from "@/lib/team-fns";
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  downloadCsv,
  formatDate,
  paymentLabel,
} from "@/lib/constants";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import OrdersTable from "@/components/orders/OrdersTable";
import SavedViewsBar from "@/components/lists/SavedViewsBar";
import OrdersKanban from "@/components/orders/OrdersKanban";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/orders/")({
  validateSearch: (search) => ({ status: typeof search.status === "string" ? search.status : undefined }),
  component: OrdersPage,
});

function OrdersPage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const permissions = workspace?.access?.permissions || [];
  const canWriteOrders = permissions.includes("*") || permissions.includes("orders.write");
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { status: statusParam } = Route.useSearch();

  const [view, setView] = useState("table");
  const [searchInput, setSearchInput] = useState("");
  const search = useDeferredValue(searchInput.trim());
  const [status, setStatus] = useState(statusParam || "all");
  useEffect(() => {
    if (statusParam) setStatus(statusParam);
  }, [statusParam]);
  const [wilaya, setWilaya] = useState("all");
  const [companyId, setCompanyId] = useState("all");
  const [payment, setPayment] = useState("all");
  const [productId, setProductId] = useState("all");
  const [assignedId, setAssignedId] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selected, setSelected] = useState([]);
  const [bulkStatus, setBulkStatus] = useState("");

  const { data: wilayas = [] } = useQuery({
    queryKey: ["wilayas"],
    queryFn: async () => (await base44.entities.Wilaya.list({ sort: "code", limit: 100 })).items ?? [],
    staleTime: Infinity,
  });
  const { data: products = [] } = useQuery({
    queryKey: ["order-products", store?.id],
    enabled: !!store?.id,
    staleTime: 60_000,
    queryFn: async () => {
      const page = await base44.entities.Product.filter({ store_id: store.id }, { sort: "name", limit: 200 });
      return page?.items ?? [];
    },
  });
  const fetchTeam = useServerFn(getTeam);
  const { data: team } = useQuery({
    queryKey: ["team-members", store?.id],
    enabled: !!store?.id,
    retry: false,
    staleTime: 60_000,
    queryFn: () => fetchTeam().catch(() => null),
  });
  const members = team?.members ?? [];

  const ordersQuery = useInfiniteQuery({
    queryKey: ["orders", store?.id, status, wilaya, companyId, payment, productId, assignedId, dateFrom, dateTo, search],
    enabled: !!store?.id,
    initialPageParam: null,
    queryFn: ({ pageParam }) =>
      listSellerOrders({
        data: {
          status: status === "all" ? null : status,
          wilaya: wilaya === "all" ? null : wilaya,
          company: companyId === "all" ? null : companyId,
          payment: payment === "all" ? null : payment,
          product: productId === "all" ? null : productId,
          assigned: assignedId === "all" ? null : assignedId,
          from: dateFrom || null,
          to: dateTo || null,
          search: search || null,
          cursor: pageParam,
          limit: view === "board" ? 120 : 50,
        },
      }),
    getNextPageParam: (last) => (last?.has_more ? last.next_cursor : undefined),
  });

  const pages = ordersQuery.data?.pages ?? [];
  const items = useMemo(() => pages.flatMap((page) => page?.items ?? []), [pages]);
  const counts = pages[0]?.counts ?? {};
  const companies = pages[0]?.companies ?? [];
  const duplicatePhones = useMemo(
    () => [...new Set(pages.flatMap((page) => page?.duplicate_phones ?? []))],
    [pages],
  );

  const bulkMutation = useMutation({
    mutationFn: (payload) => bulkUpdateOrderStatus({ data: payload }),
    onSuccess: (result) => {
      queryClient.invalidateQueries();
      setSelected([]);
      setBulkStatus("");
      if (result.failed.length === 0) {
        toast.success(`تم تحديث ${result.updated.length} طلب`);
      } else {
        toast.warning(
          `تم تحديث ${result.updated.length} طلب، وتعذر تحديث ${result.failed.length} (انتقال غير مسموح)`,
        );
      }
    },
    onError: (error) => toast.error(error?.message || "تعذر تحديث الطلبات"),
  });

  const assignMutation = useMutation({
    mutationFn: (payload) => assignOrders({ data: payload }),
    onSuccess: (result) => {
      queryClient.invalidateQueries();
      setSelected([]);
      if (result?.reason === "no_members") {
        toast.warning("لا يوجد عضو فريق بصلاحية إدارة الطلبات");
      } else {
        toast.success(`تم إسناد ${result.assigned} طلب`);
      }
    },
    onError: (error) => toast.error(error?.message || "تعذر إسناد الطلبات"),
  });

  const toggle = (id) =>
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  const toggleAll = (checked) => setSelected(checked ? items.map((order) => order.id) : []);

  const applyView = (params) => {
    setSearchInput(params.search || "");
    setStatus(params.status || "all");
    setWilaya(params.wilaya || "all");
    setCompanyId(params.company || "all");
    setPayment(params.payment || "all");
    setProductId(params.product || "all");
    setAssignedId(params.assigned || "all");
    setDateFrom(params.from || "");
    setDateTo(params.to || "");
    setView(params.view === "board" ? "board" : "table");
  };

  const exportRows = (rows) =>
    downloadCsv(
      `orders-${new Date().toISOString().slice(0, 10)}.csv`,
      rows.map((order) => [
        order.order_number,
        order.customer_name,
        order.phone,
        order.wilaya_name,
        order.municipality,
        order.items_count,
        order.total,
        ORDER_STATUSES.find((s) => s.value === order.status)?.label || order.status,
        paymentLabel(order.payment_method),
        order.delivery_company_name,
        order.tracking_number,
        formatDate(order.created_date),
      ]),
      [
        "رقم الطلب",
        "الزبون",
        "الهاتف",
        "الولاية",
        "البلدية",
        "القطع",
        "الإجمالي",
        "الحالة",
        "طريقة الدفع",
        "شركة التوصيل",
        "رقم التتبع",
        "التاريخ",
      ],
    );

  const selectedOrders = items.filter((order) => selected.includes(order.id));
  const hasFilters =
    status !== "all" ||
    wilaya !== "all" ||
    companyId !== "all" ||
    payment !== "all" ||
    productId !== "all" ||
    assignedId !== "all" ||
    !!dateFrom ||
    !!dateTo ||
    !!search;
  const resetFilters = () => {
    setStatus("all");
    setWilaya("all");
    setCompanyId("all");
    setPayment("all");
    setProductId("all");
    setAssignedId("all");
    setDateFrom("");
    setDateTo("");
    setSearchInput("");
  };

  return (
    <div>
      <PageHeader
        title="الطلبات"
        description={`${items.length} طلب معروض${duplicatePhones.length ? ` — ${duplicatePhones.length} رقم مكرر` : ""}`}
        action={
          <>
            <Button
              variant="outline"
              onClick={() => exportRows(selectedOrders.length ? selectedOrders : items)}
              className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium text-foreground hover:bg-paper-2"
            >
              <Download className="h-4 w-4" /> تصدير {selectedOrders.length ? "المحدد" : "CSV"}
            </Button>
            {canWriteOrders ? <Link to="/orders/new"><Button className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"><Plus className="h-4 w-4" /> طلب جديد</Button></Link> : null}
          </>
        }
      />

      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[11.5px] text-muted-foreground">احفظ تركيبة البحث والفلاتر للرجوع إليها لاحقاً.</p>
        <SavedViewsBar
          page="orders"
          params={{ search, status, wilaya, company: companyId, payment, product: productId, assigned: assignedId, from: dateFrom, to: dateTo, view }}
          onApply={applyView}
        />
      </div>

      <div className="mb-3 rounded-lg border border-border bg-card p-3 sm:p-4">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="بحث بالرقم أو الزبون أو الهاتف"
              className="pr-9"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger>
              <SelectValue placeholder="الحالة" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectItem value="all">كل الحالات</SelectItem>
              {ORDER_STATUSES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label} {counts[item.value] ? `(${counts[item.value]})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={wilaya} onValueChange={setWilaya}>
            <SelectTrigger>
              <SelectValue placeholder="الولاية" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectItem value="all">كل الولايات</SelectItem>
              {wilayas.map((item) => (
                <SelectItem key={item.code} value={item.code}>
                  {item.code} — {item.name_ar}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={companyId} onValueChange={setCompanyId}>
            <SelectTrigger>
              <SelectValue placeholder="شركة التوصيل" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الشركات</SelectItem>
              {companies.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={payment} onValueChange={setPayment}>
            <SelectTrigger>
              <SelectValue placeholder="طريقة الدفع" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل طرق الدفع</SelectItem>
              {PAYMENT_METHODS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {products.length ? (
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger>
                <SelectValue placeholder="المنتج" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value="all">كل المنتجات</SelectItem>
                {products.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          {members.length ? (
            <Select value={assignedId} onValueChange={setAssignedId}>
              <SelectTrigger>
                <SelectValue placeholder="المسؤول" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value="all">كل أعضاء الفريق</SelectItem>
                {members.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.full_name || member.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <Input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} aria-label="من تاريخ" />
          <Input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} aria-label="إلى تاريخ" />
          <div className="flex items-center gap-1.5">
            <div className="flex flex-1 items-center gap-0.5 rounded-md border border-border bg-paper-2 p-1">
              <button
                type="button"
                onClick={() => setView("table")}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-[7px] px-2 py-1.5 text-[12px] font-medium transition-colors",
                  view === "table" ? "bg-rail text-white" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="h-3.5 w-3.5" /> جدول
              </button>
              <button
                type="button"
                onClick={() => setView("board")}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-[7px] px-2 py-1.5 text-[12px] font-medium transition-colors",
                  view === "board" ? "bg-rail text-white" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> لوحة
              </button>
            </div>
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 shrink-0 rounded-md px-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-paper-2 hover:text-foreground"
              >
                مسح
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {canWriteOrders && selected.length > 0 ? (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-rail px-3 py-2.5 text-white">
          <span className="num rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-semibold">
            {selected.length} طلب محدد
          </span>
          <Select value={bulkStatus} onValueChange={setBulkStatus}>
            <SelectTrigger className="h-9 w-[180px] border-white/15 bg-rail-2 text-[12.5px] text-white">
              <SelectValue placeholder="الحالة الجديدة" />
            </SelectTrigger>
            <SelectContent>
              {ORDER_STATUSES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            className="h-9 rounded-md bg-primary px-4 text-[12px] font-semibold text-primary-foreground hover:bg-brand-600"
            disabled={!bulkStatus || bulkMutation.isPending}
            onClick={() => bulkMutation.mutate({ order_ids: selected, status: bulkStatus, note: "تغيير جماعي" })}
          >
            {bulkMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} تطبيق
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-9 gap-1.5 rounded-md border-white/20 bg-transparent text-[12px] text-white hover:bg-white/10 hover:text-white"
            disabled={assignMutation.isPending}
            onClick={() => assignMutation.mutate({ order_ids: selected, member_id: null })}
          >
            {assignMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserRound className="h-4 w-4" />}
            توزيع تلقائي
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-9 gap-1.5 text-[12px] text-rail-foreground hover:bg-white/10 hover:text-white"
            onClick={() => exportRows(selectedOrders)}
          >
            <Download className="h-4 w-4" /> تصدير المحدد
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="ms-auto h-9 text-[12px] text-rail-muted hover:bg-white/10 hover:text-white"
            onClick={() => setSelected([])}
          >
            إلغاء التحديد
          </Button>
        </div>
      ) : null}

      {ordersQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-[52px] rounded-lg border border-border shimmer" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="لا توجد طلبات"
          description="ابدأ بتسجيل طلب يدوياً أو شارك رابط متجرك ليطلب زبائنك مباشرة."
          action={canWriteOrders ? <Link to="/orders/new"><Button className="h-10 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600">تسجيل طلب</Button></Link> : null}
        />
      ) : view === "board" ? (
        <OrdersKanban
          orders={items}
          counts={counts}
          onOpen={(order) => navigate({ to: "/orders/$orderId", params: { orderId: order.id } })}
          onMove={(order, status) =>
            bulkMutation.mutate({ order_ids: [order.id], status, note: "تغيير من اللوحة" })
          }
          canWriteOrders={canWriteOrders}
        />
      ) : (
        <OrdersTable
          orders={items}
          selected={selected}
          onToggle={toggle}
          onToggleAll={toggleAll}
          duplicatePhones={duplicatePhones}
          canWriteOrders={canWriteOrders}
        />
      )}

      {ordersQuery.hasNextPage ? (
        <div className="mt-3 text-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => ordersQuery.fetchNextPage()}
            disabled={ordersQuery.isFetchingNextPage}
            className="h-10 rounded-md border-border px-5 text-[12.5px] font-medium hover:bg-paper-2"
          >
            {ordersQuery.isFetchingNextPage ? "جارٍ التحميل…" : "تحميل المزيد"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}