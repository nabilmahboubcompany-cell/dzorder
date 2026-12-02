import { useDeferredValue, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, Loader2, Search, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useWorkspace } from "@/hooks/useWorkspace";
import { listCustomers } from "@/lib/customers-fns";
import { CUSTOMER_SEGMENTS, downloadCsv, formatDate, formatMoney, formatNumber, segmentLabel } from "@/lib/constants";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import KpiRow from "@/components/dashboard/KpiRow";
import CustomersTable from "@/components/customers/CustomersTable";
import NewCustomerDialog from "@/components/customers/NewCustomerDialog";
import SavedViewsBar from "@/components/lists/SavedViewsBar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/customers/")({
  component: CustomersPage,
});

const SORTS = [
  { value: "recent", label: "الأحدث طلباً" },
  { value: "spent", label: "الأكثر إنفاقاً" },
  { value: "orders", label: "الأكثر طلبات" },
  { value: "name", label: "الاسم" },
];

function CustomersPage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const [searchInput, setSearchInput] = useState("");
  const search = useDeferredValue(searchInput.trim());
  const [segment, setSegment] = useState("all");
  const [wilaya, setWilaya] = useState("all");
  const [sort, setSort] = useState("recent");
  const [visible, setVisible] = useState(30);

  const { data: wilayas = [] } = useQuery({
    queryKey: ["wilayas-list"],
    queryFn: async () => (await base44.entities.Wilaya.list({ sort: "code", limit: 100 })).items ?? [],
    staleTime: Infinity,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["customers", store?.id, search, segment, wilaya, sort],
    enabled: !!store?.id,
    queryFn: () =>
      listCustomers({
        data: {
          search: search || null,
          segment,
          wilaya: wilaya === "all" ? null : wilaya,
          sort,
        },
      }),
  });

  const items = data?.items ?? [];
  const counts = data?.counts ?? {};
  const totals = data?.totals ?? {};
  const shown = useMemo(() => items.slice(0, visible), [items, visible]);

  const exportCsv = () =>
    downloadCsv(
      `customers-${new Date().toISOString().slice(0, 10)}.csv`,
      items.map((customer) => [
        customer.full_name,
        customer.phone,
        customer.wilaya_name,
        customer.municipality,
        customer.address,
        customer.orders_count,
        customer.delivered_count,
        customer.cancelled_count,
        customer.total_spent,
        customer.avg_order_value,
        formatDate(customer.last_order_date),
        customer.segments.map(segmentLabel).join(" / "),
        (customer.tags || []).join(" / "),
      ]),
      ["الاسم", "الهاتف", "الولاية", "البلدية", "العنوان", "الطلبات", "المسلّمة", "الملغاة", "إجمالي المشتريات", "متوسط الطلب", "آخر طلب", "الشرائح", "الوسوم"],
    );

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="الزبائن"
        description={`${formatNumber(totals.customers)} زبون — ${formatNumber(items.length)} مطابق`}
        action={
          <>
            <Button
              variant="outline"
              onClick={exportCsv}
              className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium text-foreground hover:bg-paper-2"
            >
              <Download className="h-4 w-4" /> تصدير CSV
            </Button>
            <NewCustomerDialog store={store} />
          </>
        }
      />

      <KpiRow
        items={[
          { label: "إجمالي الزبائن", value: formatNumber(totals.customers), hint: "كل من طلب من متجرك" },
          { label: "إيرادات من الزبائن", value: data?.can_read_finance ? formatMoney(totals.revenue) : "غير متاح", hint: "الطلبات المسلّمة" },
          { label: "إجمالي المشتريات", value: data?.can_read_finance ? formatMoney(totals.spent) : "غير متاح", hint: "قيمة الطلبات كلها" },
          { label: "متوسط إنفاق الزبون", value: data?.can_read_finance ? formatMoney(totals.avg) : "غير متاح", hint: "لكل زبون" },
        ]}
      />

      <div className="mt-3 flex flex-wrap gap-1.5">
        {CUSTOMER_SEGMENTS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => {
              setSegment(item.value);
              setVisible(30);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors",
              segment === item.value
                ? "border-rail bg-rail text-white"
                : "border-border bg-card text-muted-foreground hover:bg-paper-2 hover:text-foreground",
            )}
          >
            {item.label}
            <span className="num opacity-70">{counts[item.value] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-[11.5px] text-muted-foreground">احفظ تركيبة البحث والفلترة للرجوع إليها لاحقاً.</p>
        <SavedViewsBar
          page="customers"
          params={{ search, segment, wilaya, sort }}
          onApply={(params) => {
            setSearchInput(params.search || "");
            setSegment(params.segment || "all");
            setWilaya(params.wilaya || "all");
            setSort(params.sort || "recent");
            setVisible(30);
          }}
        />
      </div>

      <div className="mt-2 rounded-lg border border-border bg-card p-3 sm:p-4">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="بحث بالاسم أو الهاتف"
              className="pr-9"
            />
          </div>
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
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-3">
        {items.length === 0 ? (
          <EmptyState
            icon={Users}
            title="لا يوجد زبائن مطابقون"
            description="يُضاف الزبائن تلقائياً عند تسجيل أول طلب."
          />
        ) : (
          <div>
            <CustomersTable customers={shown} />
            {items.length > shown.length ? (
              <div className="mt-3 text-center">
                <Button
                  variant="outline"
                  onClick={() => setVisible((value) => value + 30)}
                  className="h-10 rounded-md border-border px-5 text-[12.5px] font-medium hover:bg-paper-2"
                >
                  تحميل المزيد ({items.length - shown.length})
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}