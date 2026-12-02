import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Loader2, Printer } from "lucide-react";
import { getShipmentDetail } from "@/lib/delivery-fns";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import DeliverySlip from "@/components/delivery/DeliverySlip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/delivery/print")({
  validateSearch: (search) => ({ ids: typeof search.ids === "string" ? search.ids : "" }),
  component: BulkPrintPage,
});

function BulkPrintPage() {
  const { ids } = Route.useSearch();
  const [layout, setLayout] = useState("a4");
  const idList = ids
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 30);

  const { data, isLoading } = useQuery({
    queryKey: ["bulk-slips", ids],
    enabled: idList.length > 0,
    queryFn: async () => Promise.all(idList.map((id) => getShipmentDetail({ data: { id } }))),
  });

  const slips = (data ?? []).filter(Boolean);

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (slips.length === 0) {
    return (
      <EmptyState
        title="لم يتم تحديد أي شحنة"
        description="ارجع إلى صفحة التوصيل وحدد الشحنات التي تريد طباعة وصولاتها."
        action={
          <Link to="/delivery">
            <Button className="bg-brand-600 hover:bg-brand-700">رجوع للتوصيل</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <div className="no-print">
        <Link to="/delivery" className="mb-4 inline-flex items-center gap-1.5 text-sm text-navy-500 hover:text-navy-800">
          <ArrowRight className="h-4 w-4" /> رجوع للتوصيل
        </Link>
        <PageHeader
          title={`طباعة ${slips.length} وصل تسليم`}
          description="اختر التنسيق ثم اضغط طباعة. تُطبع كل شحنة في صفحة منفصلة."
          action={
            <>
              <div className="flex items-center gap-1 rounded-lg bg-navy-50 p-1">
                {[
                  { value: "a4", label: "A4" },
                  { value: "thermal", label: "حراري" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setLayout(option.value)}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-medium",
                      layout === option.value ? "bg-white text-navy-900 shadow-sm" : "text-navy-500",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <Button onClick={() => window.print()} className="gap-2 bg-brand-600 hover:bg-brand-700">
                <Printer className="h-4 w-4" /> طباعة
              </Button>
            </>
          }
        />
      </div>

      <div className="print-area space-y-6 overflow-x-auto rounded-2xl border border-navy-100 bg-white p-4">
        {slips.map((slip) => (
          <div key={slip.shipment.id} className="break-after-page">
            <DeliverySlip
              store={slip.store}
              order={slip.order}
              shipment={slip.shipment}
              items={slip.items}
              layout={layout}
            />
          </div>
        ))}
      </div>
    </div>
  );
}