import { useDeferredValue, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText, Loader2, PackagePlus, Printer, Search, Truck, Wallet } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getDeliveryWorkspace } from "@/lib/delivery-fns";
import {
  SHIPMENT_STATUSES,
  downloadCsv,
  formatDate,
  formatMoney,
  shipmentMeta,
} from "@/lib/constants";
import { EmptyState, PageHeader, StatCard } from "@/components/dashboard/ui";
import DeliveryCompanies from "@/components/delivery/DeliveryCompanies";
import DeliveryRates from "@/components/delivery/DeliveryRates";
import NewShipmentDialog from "@/components/delivery/NewShipmentDialog";
import ManifestDialog from "@/components/delivery/ManifestDialog";
import StaleShipmentsPanel from "@/components/delivery/StaleShipmentsPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/delivery")({
  component: DeliveryPage,
});

function DeliveryPage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState("");
  const search = useDeferredValue(searchInput.trim());
  const [company, setCompany] = useState("all");
  const [status, setStatus] = useState("all");
  const [wilaya, setWilaya] = useState("all");
  const [selected, setSelected] = useState([]);
  const [newOpen, setNewOpen] = useState(false);
  const [manifestOpen, setManifestOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["delivery", store?.id, company, status, wilaya, search],
    enabled: !!store?.id,
    queryFn: () =>
      getDeliveryWorkspace({
        data: {
          company: company === "all" ? null : company,
          status: status === "all" ? null : status,
          wilaya: wilaya === "all" ? null : wilaya,
          search: search || null,
        },
      }),
  });

  const shipments = data?.shipments ?? [];
  const owedByCompany = useMemo(() => {
    const map = {};
    shipments.forEach((shipment) => {
      if (shipment.status !== "delivered") return;
      const key = shipment.delivery_company_name || "غير محددة";
      map[key] = (map[key] || 0) + shipment.outstanding;
    });
    return map;
  }, [shipments]);

  const toggle = (id) =>
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  const exportShipments = () =>
    downloadCsv(
      `shipments-${new Date().toISOString().slice(0, 10)}.csv`,
      shipments.map((shipment) => [
        shipment.order_number,
        shipment.customer_name,
        shipment.phone,
        shipment.wilaya_name,
        shipment.delivery_company_name,
        shipment.tracking_number,
        shipmentMeta(shipment.status).label,
        shipment.cod_amount,
        shipment.transferred_amount,
        shipment.outstanding,
        formatDate(shipment.shipped_date),
        formatDate(shipment.delivered_date),
      ]),
      ["رقم الطلب", "الزبون", "الهاتف", "الولاية", "الشركة", "التتبع", "الحالة", "مبلغ التحصيل", "المحوّل", "المستحق", "الإرسال", "التسليم"],
    );

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!data) {
    return <EmptyState icon={Truck} title="أنشئ متجرك أولاً" description="إدارة التوصيل مرتبطة بمتجرك." />;
  }

  return (
    <div>
      <PageHeader
        title="التوصيل"
        description={`${shipments.length} شحنة معروضة — ${formatMoney(data.stats.outstanding)} مستحقة لدى الشركات`}
        action={
          <>
            <Button variant="outline" onClick={exportShipments} className="gap-2 border-navy-200">
              <Download className="h-4 w-4" /> تصدير
            </Button>
            <Button variant="outline" className="gap-2 border-navy-200" onClick={() => setNewOpen(true)}>
              <PackagePlus className="h-4 w-4" /> طرد جديد
            </Button>
            <Button
              variant="outline"
              className="gap-2 border-navy-200"
              disabled={selected.length === 0}
              onClick={() => setManifestOpen(true)}
            >
              <FileText className="h-4 w-4" /> بيان شحن ({selected.length})
            </Button>
            <Button
              className="gap-2 bg-brand-600 hover:bg-brand-700"
              disabled={selected.length === 0}
              onClick={() => navigate({ to: "/delivery/print", search: { ids: selected.join(",") } })}
            >
              <Printer className="h-4 w-4" /> طباعة المحدد ({selected.length})
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="شحنات قيد الإرسال" value={data.stats.shipped + data.stats.pending} icon={Truck} />
        <StatCard label="شحنات مسلّمة" value={data.stats.delivered} />
        <StatCard label="محصّل من الشركات" value={formatMoney(data.stats.transferred)} icon={Wallet} />
        <StatCard label="مستحق لدى الشركات" value={formatMoney(data.stats.outstanding)} tone="navy" icon={Wallet} />
      </div>

      <Card className="mt-4 border-navy-100 p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="رقم الطلب، الزبون، الهاتف، التتبع"
              className="pr-9"
            />
          </div>
          <Select value={company} onValueChange={setCompany}>
            <SelectTrigger>
              <SelectValue placeholder="الشركة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الشركات</SelectItem>
              {data.companies.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger>
              <SelectValue placeholder="الحالة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              {SHIPMENT_STATUSES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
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
              {data.wilayas.map((item) => (
                <SelectItem key={item.code} value={item.code}>
                  {item.code} — {item.name_ar}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="mt-4 border-navy-100">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">الشحنات</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {shipments.length === 0 ? (
            <div className="px-4 pb-6">
              <EmptyState icon={Truck} title="لا توجد شحنات" description="تُنشأ الشحنة تلقائياً عند تأكيد وإرسال الطلب أو بتعيين شركة توصيل." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-navy-50 text-xs text-navy-500">
                  <tr>
                    <th className="px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label="تحديد الكل"
                        checked={selected.length === shipments.length && shipments.length > 0}
                        onChange={(event) => setSelected(event.target.checked ? shipments.map((item) => item.id) : [])}
                      />
                    </th>
                    <th className="px-3 py-2 text-right font-medium">الطلب</th>
                    <th className="px-3 py-2 text-right font-medium">الزبون</th>
                    <th className="px-3 py-2 text-right font-medium">الولاية</th>
                    <th className="px-3 py-2 text-right font-medium">الشركة</th>
                    <th className="px-3 py-2 text-right font-medium">الحالة</th>
                    <th className="px-3 py-2 text-right font-medium">التحصيل</th>
                    <th className="px-3 py-2 text-right font-medium">المستحق</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {shipments.map((shipment) => {
                    const meta = shipmentMeta(shipment.status);
                    return (
                      <tr key={shipment.id} className={cn("hover:bg-navy-50/40", selected.includes(shipment.id) && "bg-brand-50/40")}>
                        <td className="px-3 py-2.5">
                          <input
                            type="checkbox"
                            aria-label={`تحديد ${shipment.order_number}`}
                            checked={selected.includes(shipment.id)}
                            onChange={() => toggle(shipment.id)}
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <Link to="/delivery/$shipmentId" params={{ shipmentId: shipment.id }} className="num font-medium text-navy-900 hover:text-brand-700">
                            {shipment.order_number}
                          </Link>
                          <p className="num text-[10px] text-navy-400" dir="ltr">{shipment.tracking_number || "—"}</p>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="text-navy-800">{shipment.customer_name || "—"}</p>
                          <p className="num text-[11px] text-navy-400" dir="ltr">{shipment.phone}</p>
                        </td>
                        <td className="px-3 py-2.5 text-navy-600">{shipment.wilaya_name || "—"}</td>
                        <td className="px-3 py-2.5 text-navy-600">{shipment.delivery_company_name || "—"}</td>
                        <td className="px-3 py-2.5">
                          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", meta.tone)}>{meta.label}</span>
                        </td>
                        <td className="num px-3 py-2.5">{formatMoney(shipment.cod_amount)}</td>
                        <td className={cn("num px-3 py-2.5 font-semibold", shipment.outstanding ? "text-amber-700" : "text-navy-400")}>
                          {formatMoney(shipment.outstanding)}
                        </td>
                        <td className="px-3 py-2.5 text-left">
                          <Link to="/delivery/$shipmentId" params={{ shipmentId: shipment.id }} className="text-[11px] font-semibold text-brand-700 hover:underline">
                            تفاصيل
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <StaleShipmentsPanel />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <DeliveryCompanies companies={data.companies} owedByCompany={owedByCompany} />
        <DeliveryRates rates={data.rates} companies={data.companies} wilayas={data.wilayas} />
      </div>

      <NewShipmentDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        onCreated={() => setNewOpen(false)}
      />
      <ManifestDialog open={manifestOpen} onOpenChange={setManifestOpen} ids={selected} />
    </div>
  );
}