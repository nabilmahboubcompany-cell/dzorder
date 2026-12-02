import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Building2, Inbox, Mail, Phone } from "lucide-react";
import { listCustomPlanRequests, updateCustomPlanRequest } from "@/lib/plan-requests-fns";
import { formatDate, formatNumber } from "@/lib/constants";
import { AdminPageHeader, Chip, Panel } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/admin/plan-requests")({
  component: PlanRequestsPage,
});

const STATUS = {
  new: { label: "جديد", tone: "info", next: "contacted" },
  contacted: { label: "تم التواصل", tone: "amber", next: "closed" },
  closed: { label: "مغلق", tone: "emerald", next: "new" },
};

function PlanRequestsPage() {
  const queryClient = useQueryClient();
  const fetchRequests = useServerFn(listCustomPlanRequests);
  const updateRequest = useServerFn(updateCustomPlanRequest);

  const { data = [], isLoading } = useQuery({
    queryKey: ["custom-plan-requests"],
    queryFn: () => fetchRequests(),
  });

  const mutation = useMutation({
    mutationFn: (payload) => updateRequest({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-plan-requests"] });
      toast.success("تم تحديث الطلب");
    },
    onError: (error) => toast.error(error?.message || "تعذر تحديث الطلب"),
  });

  const pending = data.filter((row) => row.status === "new").length;

  return (
    <div>
      <AdminPageHeader
        title="طلبات الخطة المخصصة"
        description="طلبات وصلت من صفحة الأسعار — راجع حجم الطلبات والفريق قبل إرسال العرض."
        badge={pending ? <Chip tone="info">{formatNumber(pending)} جديد</Chip> : null}
      />

      {isLoading ? (
        <div className="shimmer h-[240px] rounded-lg" />
      ) : data.length === 0 ? (
        <Panel className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <Inbox className="h-8 w-8 text-line-strong" strokeWidth={1.4} />
          <p className="mt-3 text-[14px] font-semibold text-foreground">لا توجد طلبات بعد</p>
          <p className="mt-1 text-[12.5px] text-muted-foreground">كل طلب يرسل من صفحة «خطة مخصصة» يظهر هنا مباشرة.</p>
        </Panel>
      ) : (
        <div className="grid gap-3">
          {data.map((row) => {
            const meta = STATUS[row.status] || STATUS.new;
            return (
              <Panel key={row.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-[15px] font-semibold text-foreground">{row.name}</h2>
                      <Chip tone={meta.tone}>{meta.label}</Chip>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                      <Building2 className="h-3.5 w-3.5" /> {row.store_name}
                      <span className="text-line-strong">·</span>
                      {formatDate(row.created_date)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
                      <span className="num">الطلبيات/شهر: {formatNumber(row.orders_per_month)}</span>
                      <span className="num">الفريق: {formatNumber(row.team_size)}</span>
                      {row.email ? (
                        <span className="inline-flex items-center gap-1" dir="ltr">
                          <Mail className="h-3 w-3" /> {row.email}
                        </span>
                      ) : null}
                      {row.phone ? (
                        <span className="inline-flex items-center gap-1" dir="ltr">
                          <Phone className="h-3 w-3" /> {row.phone}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {row.status !== "contacted" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => mutation.mutate({ id: row.id, status: "contacted" })}
                        disabled={mutation.isPending}
                      >
                        تم التواصل
                      </Button>
                    ) : null}
                    {row.status !== "closed" ? (
                      <Button
                        size="sm"
                        onClick={() => mutation.mutate({ id: row.id, status: "closed" })}
                        disabled={mutation.isPending}
                      >
                        إغلاق
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => mutation.mutate({ id: row.id, status: "new" })}
                        disabled={mutation.isPending}
                      >
                        إعادة فتح
                      </Button>
                    )}
                  </div>
                </div>
                <p className="mt-3 rounded-md bg-paper-2 px-3 py-2 text-[12px] leading-relaxed text-foreground">
                  {row.needs}
                </p>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}