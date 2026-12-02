import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, MessageSquare, Plus, Quote, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { adminMutateSiteContent } from "@/lib/admin-fns";
import { AdminEmpty, AdminPageHeader, Chip, ConfirmDialog, Panel, TableSkeleton } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_authed/admin/content")({
  component: AdminContentPage,
});

function AdminContentPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("testimonials");
  const [dialog, setDialog] = useState(null);
  const [testimonial, setTestimonial] = useState({ name: "", role: "", quote: "" });
  const [faq, setFaq] = useState({ question: "", answer: "" });
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [deletePending, setDeletePending] = useState(false);
  const mutateContent = useServerFn(adminMutateSiteContent);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-content"],
    queryFn: async () => {
      const testimonials = await base44.entities.Testimonial.list({ sort: "sort_order", limit: 50 });
      const faqs = await base44.entities.Faq.list({ sort: "sort_order", limit: 50 });
      return { testimonials: testimonials.items ?? [], faqs: faqs.items ?? [] };
    },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-content"] });

  const addTestimonial = async () => {
    if (!testimonial.name.trim() || !testimonial.quote.trim()) {
      toast.error("أدخل الاسم والشهادة");
      return;
    }
    setSaving(true);
    try {
      await mutateContent({ data: {
        entity: "Testimonial", action: "create", ...testimonial,
        sort_order: (data?.testimonials.length || 0) + 1,
      } });
      setTestimonial({ name: "", role: "", quote: "" });
      setDialog(null);
      refresh();
      toast.success("تمت إضافة الشهادة");
    } catch (error) {
      toast.error(error?.message || "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const addFaq = async () => {
    if (!faq.question.trim() || !faq.answer.trim()) {
      toast.error("أدخل السؤال والجواب");
      return;
    }
    setSaving(true);
    try {
      await mutateContent({ data: { entity: "Faq", action: "create", ...faq, sort_order: (data?.faqs.length || 0) + 1 } });
      setFaq({ question: "", answer: "" });
      setDialog(null);
      refresh();
      toast.success("تمت إضافة السؤال");
    } catch (error) {
      toast.error(error?.message || "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (entity, record) => {
    try {
      await mutateContent({ data: { entity, action: "publish", id: record.id, is_published: !record.is_published } });
      refresh();
    } catch (error) {
      toast.error(error?.message || "تعذر التحديث");
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    setDeletePending(true);
    try {
      await mutateContent({ data: { entity: removing.entity, action: "delete", id: removing.record.id } });
      refresh();
      toast.success("تم الحذف");
      setRemoving(null);
    } catch (error) {
      toast.error(error?.message || "تعذر الحذف");
    } finally {
      setDeletePending(false);
    }
  };

  if (isLoading || !data) {
    return (
      <div>
        <AdminPageHeader title="المحتوى" description="الشهادات والأسئلة الشائعة المعروضة في الموقع." />
        <Panel>
          <TableSkeleton rows={5} />
        </Panel>
      </div>
    );
  }

  const publishedTestimonials = data.testimonials.filter((item) => item.is_published).length;
  const publishedFaqs = data.faqs.filter((item) => item.is_published).length;

  return (
    <div>
      <AdminPageHeader
        title="المحتوى"
        description="ما يراه زوار المنصة في الصفحة الرئيسية."
        action={
          <Button
            className="gap-2"
            onClick={() => setDialog(tab === "testimonials" ? "testimonial" : "faq")}
          >
            <Plus className="h-4 w-4" />
            {tab === "testimonials" ? "شهادة جديدة" : "سؤال جديد"}
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-3">
          <TabsTrigger value="testimonials" className="gap-2">
            آراء العملاء
            <span className="num rounded-full bg-muted px-1.5 text-[10px] text-muted-foreground">
              {publishedTestimonials}/{data.testimonials.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="faqs" className="gap-2">
            الأسئلة الشائعة
            <span className="num rounded-full bg-muted px-1.5 text-[10px] text-muted-foreground">
              {publishedFaqs}/{data.faqs.length}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="testimonials">
          <Panel className="overflow-hidden">
            {data.testimonials.length === 0 ? (
              <AdminEmpty icon={Quote} title="لا شهادات بعد" description="أضف آراء بائعين حقيقيين لعرضها في الصفحة الرئيسية." />
            ) : (
              <div className="divide-y divide-border">
                {data.testimonials.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 px-4 py-3.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-[12px] font-bold text-primary">
                      {(item.name || "?").slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13.5px] font-semibold text-foreground">{item.name}</p>
                        {item.role ? <span className="text-[11px] text-muted-foreground">{item.role}</span> : null}
                        {!item.is_published ? <Chip tone="neutral">مسودة</Chip> : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12.5px] leading-6 text-muted-foreground">{item.quote}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span className="hidden sm:inline">منشور</span>
                        <Switch checked={!!item.is_published} onCheckedChange={() => togglePublished("Testimonial", item)} />
                      </label>
                      <button
                        type="button"
                        onClick={() => setRemoving({ entity: "Testimonial", record: item, label: item.name })}
                        aria-label="حذف"
                        className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground/70 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="faqs">
          <Panel className="overflow-hidden">
            {data.faqs.length === 0 ? (
              <AdminEmpty icon={MessageSquare} title="لا أسئلة بعد" description="أضف أسئلة يتكرر طرحها من البائعين." />
            ) : (
              <div className="divide-y divide-border">
                {data.faqs.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 px-4 py-3.5">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-[11px] font-bold text-muted-foreground">
                      ؟
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13.5px] font-semibold text-foreground">{item.question}</p>
                        {!item.is_published ? <Chip tone="neutral">مسودة</Chip> : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12.5px] leading-6 text-muted-foreground">{item.answer}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span className="hidden sm:inline">منشور</span>
                        <Switch checked={!!item.is_published} onCheckedChange={() => togglePublished("Faq", item)} />
                      </label>
                      <button
                        type="button"
                        onClick={() => setRemoving({ entity: "Faq", record: item, label: item.question })}
                        aria-label="حذف"
                        className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground/70 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </TabsContent>
      </Tabs>

      <Dialog open={!!dialog} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">{dialog === "faq" ? "سؤال جديد" : "شهادة جديدة"}</DialogTitle>
          </DialogHeader>
          {dialog === "faq" ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>السؤال</Label>
                <Input value={faq.question} onChange={(event) => setFaq({ ...faq, question: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>الجواب</Label>
                <Textarea rows={4} value={faq.answer} onChange={(event) => setFaq({ ...faq, answer: event.target.value })} />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>الاسم</Label>
                  <Input value={testimonial.name} onChange={(event) => setTestimonial({ ...testimonial, name: event.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>الصفة / الولاية</Label>
                  <Input value={testimonial.role} onChange={(event) => setTestimonial({ ...testimonial, role: event.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>الشهادة</Label>
                <Textarea rows={4} value={testimonial.quote} onChange={(event) => setTestimonial({ ...testimonial, quote: event.target.value })} />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDialog(null)} disabled={saving}>
              إلغاء
            </Button>
            <Button className="gap-2" disabled={saving} onClick={dialog === "faq" ? addFaq : addTestimonial}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              إضافة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="حذف نهائي"
        description={removing ? `سيُحذف «${removing.label}» نهائياً من الموقع. لا يمكن التراجع.` : ""}
        confirmLabel="حذف"
        pending={deletePending}
        onConfirm={confirmRemove}
      />
    </div>
  );
}