import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Headphones, Loader2, Paperclip, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { createTicket, listMyTickets } from "@/lib/support-fns";
import { TICKET_CATEGORIES, ticketCategoryMeta, ticketStatusMeta } from "@/lib/support-labels";
import { formatDateTime } from "@/lib/constants";
import { PageHeader, EmptyState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authed/_app/support/")({
  component: SupportPage,
});

function SupportPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const list = useServerFn(listMyTickets);
  const create = useServerFn(createTicket);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: "technical", subject: "", description: "" });
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({ queryKey: ["my-tickets"], queryFn: () => list() });
  const tickets = data?.tickets ?? [];

  const mutation = useMutation({
    mutationFn: (payload) => create({ data: payload }),
    onSuccess: (result) => {
      toast.success(`تم إنشاء التذكرة ${result.ticket_number}`);
      setOpen(false);
      setForm({ category: "technical", subject: "", description: "" });
      setAttachments([]);
      queryClient.invalidateQueries({ queryKey: ["my-tickets"] });
      navigate({ to: "/support/$ticketId", params: { ticketId: result.id } });
    },
    onError: (error) => toast.error(error?.message || "تعذّر إنشاء التذكرة"),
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

  const submit = () => {
    if (form.subject.trim().length < 3) return toast.error("اكتب موضوعاً واضحاً للتذكرة");
    if (form.description.trim().length < 10) return toast.error("اشرح المشكلة بتفصيل أكبر");
    mutation.mutate({ ...form, attachments });
  };

  return (
    <div>
      <PageHeader
        title="مركز الدعم"
        description={data?.open_count ? `${data.open_count} تذكرة قيد المتابعة` : "تواصل مع فريق DzOrder عند أي مشكلة"}
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-brand-600 hover:bg-brand-700">
                <Plus className="h-4 w-4" /> تذكرة جديدة
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>إنشاء تذكرة دعم</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>نوع المشكلة</Label>
                  <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TICKET_CATEGORIES.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>الموضوع</Label>
                  <Input
                    className="mt-1"
                    value={form.subject}
                    maxLength={140}
                    placeholder="مثال: الطلبات لا تظهر في لوحة التحكم"
                    onChange={(event) => setForm({ ...form, subject: event.target.value })}
                  />
                </div>
                <div>
                  <Label>تفاصيل المشكلة</Label>
                  <Textarea
                    className="mt-1"
                    rows={5}
                    maxLength={4000}
                    placeholder="اشرح ما حدث، ومتى، وما حاولت فعله…"
                    value={form.description}
                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                  />
                </div>
                <div>
                  <Label>مرفقات (اختياري)</Label>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-navy-300 px-3 py-2 text-xs text-navy-600 hover:border-brand-400">
                      {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}
                      إضافة صورة أو ملف
                      <input type="file" className="hidden" multiple onChange={uploadFiles} disabled={uploading} />
                    </label>
                    {attachments.map((uri) => (
                      <span key={uri} className="flex items-center gap-1 rounded-lg bg-navy-50 px-2 py-1 text-[11px] text-navy-600">
                        مرفق
                        <button type="button" onClick={() => setAttachments(attachments.filter((item) => item !== uri))}>
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <p className="mt-1 text-[11px] text-navy-400">تُحفظ الملفات بشكل خاص ولا يراها إلا فريق الدعم.</p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  إلغاء
                </Button>
                <Button className="bg-brand-600 hover:bg-brand-700" onClick={submit} disabled={mutation.isPending || uploading}>
                  {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  إرسال التذكرة
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState icon={Headphones} title="لا توجد تذاكر بعد" description="عند مواجهة أي مشكلة، أنشئ تذكرة وسيتابعها فريق الدعم." />
      ) : (
        <div className="space-y-2">
          {tickets.map((ticket) => {
            const status = ticketStatusMeta(ticket.status);
            return (
              <Link key={ticket.id} to="/support/$ticketId" params={{ ticketId: ticket.id }} className="block">
                <Card className="flex flex-wrap items-center justify-between gap-3 border-navy-100 p-4 transition-colors hover:border-brand-200">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="num text-[11px] text-navy-400">{ticket.ticket_number}</span>
                      <span className="rounded-full border border-navy-200 bg-white px-2 py-0.5 text-[10px] text-navy-500">
                        {ticketCategoryMeta(ticket.category).label}
                      </span>
                      {ticket.unread ? <span className="h-2 w-2 rounded-full bg-brand-500" /> : null}
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-navy-900">{ticket.subject}</p>
                    <p className="mt-0.5 text-[11px] text-navy-400">{formatDateTime(ticket.last_message_at)}</p>
                  </div>
                  <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${status.tone}`}>{status.label}</span>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}