import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ClipboardCheck, Copy, ExternalLink, FileText, Loader2, MessageSquare, Plus, ShoppingBag, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { deleteForm, duplicateForm, listForms, saveForm } from "@/lib/forms-fns";
import { FORM_TYPES } from "@/lib/order-form";
import { formatDateTime } from "@/lib/constants";
import { EmptyState, PageHeader, Panel } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/_app/forms/")({
  component: FormsPage,
});

const typeLabel = (value) => FORM_TYPES.find((type) => type.value === value)?.label || "نموذج";

const TYPE_ICONS = {
  order: ShoppingBag,
  contact: MessageSquare,
  satisfaction: ClipboardCheck,
  return: Undo2,
  offer: FileText,
};

function FormsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fetchForms = useServerFn(listForms);
  const createFn = useServerFn(saveForm);
  const duplicateFn = useServerFn(duplicateForm);
  const deleteFn = useServerFn(deleteForm);
  const [busy, setBusy] = useState("");

  const { data, isLoading } = useQuery({ queryKey: ["forms"], queryFn: () => fetchForms() });
  const forms = data?.forms ?? [];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["forms"] });

  const create = useMutation({
    mutationFn: () => createFn({ data: { name: "نموذج جديد", type: "order" } }),
    onSuccess: (result) => {
      refresh();
      navigate({ to: "/forms/$formId", params: { formId: result.id } });
    },
    onError: (error) => toast.error(error?.message || "تعذر إنشاء النموذج"),
  });

  const duplicate = useMutation({
    mutationFn: (formId) => duplicateFn({ data: { form_id: formId } }),
    onSuccess: (result) => {
      refresh();
      toast.success("تم نسخ النموذج");
      navigate({ to: "/forms/$formId", params: { formId: result.id } });
    },
    onError: (error) => toast.error(error?.message || "تعذر النسخ"),
  });

  const remove = useMutation({
    mutationFn: (formId) => deleteFn({ data: { form_id: formId } }),
    onSuccess: () => {
      refresh();
      toast.success("تم حذف النموذج");
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const copyLink = async (slug) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/f/${slug}`);
      toast.success("تم نسخ رابط النموذج");
    } catch {
      toast.error("تعذر نسخ الرابط");
    }
  };

  return (
    <div>
      <PageHeader
        title="النماذج"
        description="ابنِ نماذج الطلب والتواصل والاستبيانات مرة واحدة، واستخدمها في صفحات الهبوط وروابط /f/."
        action={
          <Button onClick={() => create.mutate()} disabled={create.isPending} className="gap-1.5">
            {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            نموذج جديد
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : forms.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="لا توجد نماذج بعد"
          description="أنشئ نموذج طلب بحقول مخصصة، واربطه بصفحة هبوط أو شارك رابطه العام."
          action={<Button onClick={() => create.mutate()}>إنشاء أول نموذج</Button>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {forms.map((form) => (
            <Panel key={form.id} className="dz-3d-card flex flex-col p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-paper-2 text-muted-foreground">
                  {(() => {
                    const Icon = TYPE_ICONS[form.type] || FileText;
                    return <Icon className="h-4 w-4" strokeWidth={1.75} />;
                  })()}
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    to="/forms/$formId"
                    params={{ formId: form.id }}
                    className="block truncate text-[14px] font-semibold text-foreground hover:text-primary"
                  >
                    {form.name}
                  </Link>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {typeLabel(form.type)} · {form.fields_count} خانة
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-[2px] text-[10.5px] font-medium ${
                    form.is_active ? "chip-success" : "chip-neutral"
                  }`}
                >
                  {form.is_active ? "نشط" : "موقوف"}
                </span>
              </div>

              <p className="mt-2 line-clamp-2 min-h-[32px] text-[11.5px] leading-relaxed text-muted-foreground">
                {form.description || `الرابط العام: /f/${form.slug}`}
              </p>

              <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                <span className="text-[11px] text-muted-foreground">
                  {form.submissions_count} رد · {formatDateTime(form.updated_date)}
                </span>
                <div className="flex items-center gap-1">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => copyLink(form.slug)} aria-label="نسخ الرابط">
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7" asChild aria-label="فتح">
                    <a href={`/f/${form.slug}`} target="_blank" rel="noreferrer">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => duplicate.mutate(form.id)}
                    aria-label="نسخ النموذج"
                  >
                    <FileText className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    disabled={busy === form.id || remove.isPending}
                    onClick={() => {
                      if (!window.confirm(`حذف النموذج «${form.name}»؟`)) return;
                      setBusy(form.id);
                      remove.mutate(form.id, { onSettled: () => setBusy("") });
                    }}
                    aria-label="حذف"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}