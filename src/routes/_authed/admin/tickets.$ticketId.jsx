import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, Lock, Send, Store, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { assignAdminTicket, getAdminTicket, replyAdminTicket, setAdminTicketStatus } from "@/lib/support-fns";
import { TICKET_STATUSES, ticketCategoryMeta, ticketStatusMeta } from "@/lib/support-labels";
import { formatDateTime } from "@/lib/constants";
import { Chip, Panel } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Attachments from "@/components/support/Attachments";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/admin/tickets/$ticketId")({
  component: AdminTicketPage,
});

const STATUS_TONE = {
  open: "info",
  in_progress: "info",
  waiting_seller: "amber",
  resolved: "emerald",
  closed: "neutral",
};

function AdminTicketPage() {
  const { ticketId } = Route.useParams();
  const queryClient = useQueryClient();
  const fetchTicket = useServerFn(getAdminTicket);
  const reply = useServerFn(replyAdminTicket);
  const setTicketStatus = useServerFn(setAdminTicketStatus);
  const assign = useServerFn(assignAdminTicket);
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [adminId, setAdminId] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-ticket", ticketId],
    queryFn: () => fetchTicket({ data: { id: ticketId } }),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-ticket", ticketId] });
    queryClient.invalidateQueries({ queryKey: ["admin-tickets"] });
    queryClient.invalidateQueries({ queryKey: ["admin-badges"] });
  };

  const replyMutation = useMutation({
    mutationFn: () => reply({ data: { id: ticketId, body, is_internal: internal } }),
    onSuccess: (result) => {
      setBody("");
      setInternal(false);
      invalidate();
      toast.success(result?.internal ? "تم حفظ الملاحظة الداخلية" : "تم إرسال الرد وإشعار البائع");
    },
    onError: (error) => toast.error(error?.message || "تعذّر إرسال الرد"),
  });

  const statusMutation = useMutation({
    mutationFn: (status) => setTicketStatus({ data: { id: ticketId, status } }),
    onSuccess: () => {
      invalidate();
      toast.success("تم تحديث حالة التذكرة");
    },
    onError: (error) => toast.error(error?.message || "تعذّر التحديث"),
  });

  const assignMutation = useMutation({
    mutationFn: () => assign({ data: { id: ticketId, admin_id: adminId } }),
    onSuccess: () => {
      invalidate();
      toast.success("تم إسناد التذكرة");
    },
    onError: (error) => toast.error(error?.message || "تعذّر الإسناد"),
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-3">
        <div className="h-4 w-24 animate-pulse rounded bg-muted" />
        <div className="h-8 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  const { ticket, messages, admins } = data;

  const send = () => {
    if (!body.trim()) {
      toast.error("اكتب رداً أولاً");
      return;
    }
    replyMutation.mutate();
  };

  return (
    <div className="pb-4">
      <Link to="/admin/tickets" className="mb-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowRight className="h-3.5 w-3.5" /> كل التذاكر
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-[24px] font-bold leading-tight text-foreground">{ticket.subject}</h1>
            <Chip tone={STATUS_TONE[ticket.status] || "neutral"}>{ticketStatusMeta(ticket.status).label}</Chip>
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted-foreground">
            <span className="num">{ticket.ticket_number}</span>
            <span>·</span>
            <span>{ticketCategoryMeta(ticket.category).label}</span>
            <span>·</span>
            <span>أُنشئت {formatDateTime(ticket.created_date)}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select value={ticket.status} onValueChange={(value) => statusMutation.mutate(value)}>
            <SelectTrigger className="h-9 w-40 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TICKET_STATUSES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-3">
          <Panel className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                  <Store className="h-3.5 w-3.5 text-muted-foreground" />
                  {ticket.store_name}
                </p>
                <p className="mt-1 text-[11.5px] text-muted-foreground" dir="ltr">{ticket.created_by_email}</p>
              </div>
              <Chip tone="neutral" dot={false}>{ticket.priority === "high" ? "أولوية عالية" : "أولوية عادية"}</Chip>
            </div>
            <p className="mt-3 whitespace-pre-line border-t border-border pt-3 text-[13.5px] leading-6 text-foreground">
              {ticket.message}
            </p>
            <Attachments items={ticket.attachments} />
          </Panel>

          <div className="space-y-2.5">
            {messages.map((message) => {
              const isAdmin = message.author_role === "admin";
              const isSystem = message.author_role === "system";

              if (message.is_internal) {
                return (
                  <div key={message.id} className="rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-3.5">
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-amber-800">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold">
                        <Lock className="h-3 w-3" /> ملاحظة داخلية — لا يراها البائع
                      </span>
                      <span>{message.author_name}</span>
                      <span>{formatDateTime(message.created_date)}</span>
                    </div>
                    <p className="whitespace-pre-line text-[13px] text-amber-900">{message.body}</p>
                    <Attachments items={message.attachments} />
                  </div>
                );
              }

              return (
                <div key={message.id} className={cn("flex", isAdmin ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[92%] rounded-2xl border p-3.5 sm:max-w-[85%]",
                      isAdmin ? "border-primary/15 bg-primary/[0.06]" : "border-border bg-card",
                    )}
                  >
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="font-semibold text-foreground">{message.author_name}</span>
                      <span>{isSystem ? "النظام" : isAdmin ? "فريق الدعم" : "البائع"}</span>
                      <span>{formatDateTime(message.created_date)}</span>
                    </div>
                    <p className="whitespace-pre-line text-[13.5px] leading-6 text-foreground">{message.body}</p>
                    <Attachments items={message.attachments} />
                  </div>
                </div>
              );
            })}
          </div>

          <Panel className={cn("sticky bottom-3 p-3 transition-colors", internal ? "border-amber-300 bg-amber-50/40" : "")}>
            <Textarea
              rows={3}
              value={body}
              maxLength={4000}
              placeholder={internal ? "ملاحظة داخلية لا يراها البائع…" : "اكتب ردك للبائع… (Ctrl+Enter للإرسال)"}
              onChange={(event) => setBody(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === "Enter") send();
              }}
              className="border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
              <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
                {[
                  { value: false, label: "رد للبائع" },
                  { value: true, label: "ملاحظة داخلية" },
                ].map((option) => (
                  <button
                    key={String(option.value)}
                    type="button"
                    onClick={() => setInternal(option.value)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[11.5px] transition-colors",
                      internal === option.value
                        ? option.value
                          ? "bg-amber-100 font-semibold text-amber-800"
                          : "bg-primary/10 font-semibold text-primary"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <Button className="gap-2" disabled={replyMutation.isPending || !body.trim()} onClick={send}>
                {replyMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {internal ? "حفظ الملاحظة" : "إرسال الرد"}
              </Button>
            </div>
          </Panel>
        </div>

        <div className="space-y-3">
          <Panel className="p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
              <UserPlus className="h-3.5 w-3.5 text-muted-foreground" /> المسؤول
            </p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              {ticket.assigned_to_name ? `مسندة إلى ${ticket.assigned_to_name}` : "غير مسندة بعد"}
            </p>
            <Select value={adminId} onValueChange={setAdminId}>
              <SelectTrigger className="mt-2 h-9 w-full text-xs">
                <SelectValue placeholder="اختر مسؤولاً" />
              </SelectTrigger>
              <SelectContent>
                {admins.map((admin) => (
                  <SelectItem key={admin.id} value={admin.id}>
                    {admin.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              className="mt-2 w-full text-xs"
              disabled={!adminId || assignMutation.isPending}
              onClick={() => assignMutation.mutate()}
            >
              {assignMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              إسناد التذكرة
            </Button>
          </Panel>

          <Panel className="p-4">
            <p className="text-[12px] font-semibold text-foreground">تفاصيل</p>
            <dl className="mt-2 space-y-2 text-[12px]">
              {[
                ["الحالة", ticketStatusMeta(ticket.status).label],
                ["النوع", ticketCategoryMeta(ticket.category).label],
                ["المتجر", ticket.store_name],
                ["المرسل", ticket.created_by_email],
                ["آخر رسالة", formatDateTime(ticket.last_message_at)],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="max-w-[60%] truncate text-end font-medium text-foreground" dir={label === "المرسل" ? "ltr" : undefined}>
                    {value || "—"}
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>
        </div>
      </div>
    </div>
  );
}