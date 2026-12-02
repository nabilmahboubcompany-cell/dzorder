import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, Lock, Paperclip, Send } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { closeTicket, getTicket, replyTicket } from "@/lib/support-fns";
import { ticketCategoryMeta, ticketStatusMeta } from "@/lib/support-labels";
import { formatDateTime } from "@/lib/constants";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import Attachments from "@/components/support/Attachments";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/support/$ticketId")({
  component: TicketPage,
});

function TicketPage() {
  const { ticketId } = Route.useParams();
  const queryClient = useQueryClient();
  const fetchTicket = useServerFn(getTicket);
  const reply = useServerFn(replyTicket);
  const close = useServerFn(closeTicket);
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["ticket", ticketId],
    queryFn: () => fetchTicket({ data: { id: ticketId } }),
  });

  const replyMutation = useMutation({
    mutationFn: () => reply({ data: { id: ticketId, body, attachments } }),
    onSuccess: () => {
      setBody("");
      setAttachments([]);
      queryClient.invalidateQueries({ queryKey: ["ticket", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["my-tickets"] });
    },
    onError: (error) => toast.error(error?.message || "تعذّر إرسال الرد"),
  });

  const closeMutation = useMutation({
    mutationFn: () => close({ data: { id: ticketId } }),
    onSuccess: () => {
      toast.success("تم إغلاق التذكرة");
      queryClient.invalidateQueries({ queryKey: ["ticket", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["my-tickets"] });
    },
    onError: (error) => toast.error(error?.message || "تعذّر الإغلاق"),
  });

  const uploadFiles = async (event) => {
    const files = Array.from(event.target.files || []).slice(0, 3 - attachments.length);
    if (!files.length) return;
    setUploading(true);
    try {
      for (const file of files) {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        setAttachments((prev) => [...prev, file_uri]);
      }
    } catch {
      toast.error("تعذّر رفع المرفق");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  if (isLoading || !data) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
      </div>
    );
  }

  const { ticket, messages } = data;
  const status = ticketStatusMeta(ticket.status);
  const closed = ticket.status === "closed";

  return (
    <div>
      <Link to="/support" className="mb-3 inline-flex items-center gap-1.5 text-xs text-navy-500 hover:text-brand-700">
        <ArrowRight className="h-3.5 w-3.5" /> كل التذاكر
      </Link>

      <PageHeader
        title={ticket.subject}
        description={`${ticket.ticket_number} • ${ticketCategoryMeta(ticket.category).label}`}
        action={
          <div className="flex items-center gap-2">
            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${status.tone}`}>{status.label}</span>
            {!closed ? (
              <Button variant="outline" size="sm" className="border-navy-200" onClick={() => closeMutation.mutate()} disabled={closeMutation.isPending}>
                إغلاق التذكرة
              </Button>
            ) : null}
          </div>
        }
      />

      <Card className="border-navy-100 p-4">
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-navy-700">{ticket.message}</p>
            <Attachments items={ticket.attachments} />
          </div>
        </div>
      </Card>

      <div className="mt-4 space-y-3">
        {messages.map((message) => {
          const mine = message.author_role === "seller";
          return (
            <div key={message.id} className={cn("flex", mine ? "justify-start" : "justify-end")}>
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl border p-3.5 text-sm",
                  mine ? "border-navy-100 bg-white text-navy-800" : "border-brand-100 bg-brand-50/70 text-brand-900",
                )}
              >
                <div className="mb-1 flex items-center gap-2 text-[11px] text-navy-400">
                  <span className="font-semibold text-navy-600">{mine ? "أنت" : message.author_name}</span>
                  <span>{formatDateTime(message.created_date)}</span>
                </div>
                <p className="whitespace-pre-line leading-relaxed">{message.body}</p>
                <Attachments items={message.attachments} />
              </div>
            </div>
          );
        })}
      </div>

      <Card className="mt-4 border-navy-100 p-4">
        {closed ? (
          <div className="flex items-center gap-2 text-sm text-navy-500">
            <Lock className="h-4 w-4" /> التذكرة مغلقة. يمكنك إنشاء تذكرة جديدة عند الحاجة.
          </div>
        ) : (
          <>
            <Textarea
              rows={3}
              value={body}
              maxLength={4000}
              placeholder="اكتب ردك هنا…"
              onChange={(event) => setBody(event.target.value)}
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-navy-300 px-2.5 py-1.5 text-[11px] text-navy-600 hover:border-brand-400">
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}
                  إرفاق ملف
                  <input type="file" className="hidden" multiple onChange={uploadFiles} disabled={uploading} />
                </label>
                {attachments.length ? <span className="text-[11px] text-navy-500">{attachments.length} مرفق</span> : null}
              </div>
              <Button
                className="gap-2 bg-brand-600 hover:bg-brand-700"
                onClick={() => (body.trim() ? replyMutation.mutate() : toast.error("اكتب رداً أولاً"))}
                disabled={replyMutation.isPending || uploading}
              >
                {replyMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                إرسال
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}