import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LifeBuoy, Search } from "lucide-react";
import { listAdminTickets } from "@/lib/support-fns";
import { TICKET_CATEGORIES, TICKET_STATUSES, ticketCategoryMeta, ticketStatusMeta } from "@/lib/support-labels";
import { formatDateTime } from "@/lib/constants";
import { AdminEmpty, AdminPageHeader, Chip, Panel, TableSkeleton } from "@/components/admin/kit";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/admin/tickets/")({
  component: AdminTicketsPage,
});

const STATUS_TONE = {
  open: "info",
  in_progress: "info",
  waiting_seller: "amber",
  resolved: "emerald",
  closed: "neutral",
};

function AdminTicketsPage() {
  const list = useServerFn(listAdminTickets);
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-tickets", status, category, search],
    queryFn: () =>
      list({
        data: {
          status: status || undefined,
          category: category || undefined,
          search: search.trim() || undefined,
        },
      }),
  });

  const tickets = data?.tickets ?? [];
  const counts = data?.counts ?? {};

  const countCells = [
    { value: "", label: "مفتوحة", count: counts.open || 0, tone: "text-sky-700" },
    { value: "waiting_seller", label: "بانتظار البائع", count: counts.waiting_seller || 0, tone: "text-amber-600" },
    { value: "in_progress", label: "قيد المعالجة", count: counts.in_progress || 0, tone: "text-foreground" },
  ];

  return (
    <div>
      <AdminPageHeader
        title="تذاكر الدعم"
        description="طلبات البائعين مرتبة حسب الأولوية والحالة."
        badge={<Chip tone="neutral" dot={false}>{tickets.length} تذكرة</Chip>}
      />

      <div className="mb-3 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
        {countCells.map((cell) => {
          const active = status === cell.value;
          return (
            <button
              key={cell.label}
              type="button"
              onClick={() => setStatus(cell.value)}
              className={`bg-card px-4 py-3 text-right transition-colors hover:bg-muted/50 ${active ? "ring-1 ring-inset ring-primary/30" : ""}`}
            >
              <p className="text-[11.5px] text-muted-foreground">{cell.label}</p>
              <p className={`num mt-1 font-display text-[26px] font-bold leading-none ${cell.tone}`}>{cell.count}</p>
            </button>
          );
        })}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ابحث بالموضوع أو الرقم أو المتجر…"
            className="h-10 pe-9"
          />
        </div>
        <Select value={status || "all"} onValueChange={(value) => setStatus(value === "all" ? "" : value)}>
          <SelectTrigger className="h-10 w-44">
            <SelectValue placeholder="كل الحالات" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الحالات</SelectItem>
            {TICKET_STATUSES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={category || "all"} onValueChange={(value) => setCategory(value === "all" ? "" : value)}>
          <SelectTrigger className="h-10 w-44">
            <SelectValue placeholder="كل الأنواع" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الأنواع</SelectItem>
            {TICKET_CATEGORIES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Panel className="overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={6} />
        ) : tickets.length === 0 ? (
          <AdminEmpty icon={LifeBuoy} title="لا تذاكر مطابقة" description="جرّب تغيير الفلاتر أو البحث بكلمة أخرى." />
        ) : (
          <div className="divide-y divide-border">
            {tickets.map((ticket) => {
              const statusInfo = ticketStatusMeta(ticket.status);
              const awaiting = ticket.status === "open" || ticket.status === "in_progress";
              return (
                <Link
                  key={ticket.id}
                  to="/admin/tickets/$ticketId"
                  params={{ ticketId: ticket.id }}
                  className="relative flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40"
                >
                  {awaiting ? <span className="absolute inset-y-3 start-0 w-[3px] rounded-full bg-sky-400" /> : null}
                  <span className="num mt-0.5 hidden w-16 shrink-0 text-[11px] text-muted-foreground sm:block">
                    {ticket.ticket_number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-foreground">{ticket.subject}</p>
                    <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                      {ticket.store_name}
                      <span className="mx-1.5">·</span>
                      {ticketCategoryMeta(ticket.category).label}
                      {ticket.assigned_to_name ? (
                        <>
                          <span className="mx-1.5">·</span>
                          مسندة إلى {ticket.assigned_to_name}
                        </>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <Chip tone={STATUS_TONE[ticket.status] || "neutral"}>{statusInfo.label}</Chip>
                    <span className="text-[10.5px] text-muted-foreground">{formatDateTime(ticket.last_message_at)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}