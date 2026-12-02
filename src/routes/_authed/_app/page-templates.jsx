import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LayoutTemplate, Loader2, Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createPageTemplate,
  deletePageTemplate,
  getThemeMarket,
  setActivePageTemplate,
  updatePageTemplate,
} from "@/lib/theme-market-fns";
import { EmptyState, PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import KpiRow from "@/components/dashboard/KpiRow";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import PageTypeList from "@/components/templates/PageTypeList";
import TemplateCard from "@/components/templates/TemplateCard";
import TemplateEditDialog from "@/components/templates/TemplateEditDialog";

export const Route = createFileRoute("/_authed/_app/page-templates")({
  component: PageTemplatesPage,
});

function PageTemplatesPage() {
  const queryClient = useQueryClient();
  const fetchMarket = useServerFn(getThemeMarket);
  const activateFn = useServerFn(setActivePageTemplate);
  const createFn = useServerFn(createPageTemplate);
  const updateFn = useServerFn(updatePageTemplate);
  const deleteFn = useServerFn(deletePageTemplate);

  const { data, isLoading } = useQuery({ queryKey: ["theme-market"], queryFn: () => fetchMarket() });
  const [selected, setSelected] = useState("home");
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const types = data?.page_types || [];
  const templates = data?.templates || [];
  const type = types.find((item) => item.value === selected) || types[0];
  const rows = useMemo(
    () => templates.filter((template) => template.page_type === (type?.value || "home")),
    [templates, type],
  );
  const active = rows.find((template) => template.is_active) || null;

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["theme-market"] });

  const activateMutation = useMutation({
    mutationFn: (template) => activateFn({ data: { template_id: template.id } }),
    onSuccess: () => {
      toast.success("تم تعيين القالب كنشط");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر تعيين القالب"),
  });

  const createMutation = useMutation({
    mutationFn: (source) =>
      createFn({ data: { page_type: source?.page_type || type.value, from_id: source?.id || active?.id } }),
    onSuccess: (result, source) => {
      toast.success(`أُنشئ قالب جديد بنسخ ${source?.name || active?.name || "القالب الافتراضي"}`);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر إنشاء القالب"),
  });

  const updateMutation = useMutation({
    mutationFn: (payload) => updateFn({ data: payload }),
    onSuccess: () => {
      toast.success("تم حفظ تخصيص القالب");
      setEditing(null);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر حفظ التخصيص"),
  });

  const deleteMutation = useMutation({
    mutationFn: (templateId) => deleteFn({ data: { template_id: templateId } }),
    onSuccess: () => {
      toast.success("تم حذف القالب");
      setDeleteTarget(null);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر حذف القالب"),
  });

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const busy = activateMutation.isPending || createMutation.isPending || deleteMutation.isPending;

  return (
    <div className="space-y-4">
      <PageHeader
        title="قوالب الصفحات"
        description="لكل نوع صفحة ترتيب مقاطعه الخاص. عيّن القالب النشط أو انسخ قالباً موجوداً وخصّصه."
        action={
          <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !type} className="h-9 gap-1.5 text-[12.5px]">
            {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            قالب جديد
          </Button>
        }
      />

      <KpiRow
        items={[
          { label: "أنواع الصفحات", value: types.length, hint: "لكل نوع ترتيب مقاطع" },
          { label: "إجمالي القوالب", value: templates.length, hint: "نسخ قابلة للتخصيص" },
          { label: "قوالب نشطة", value: templates.filter((template) => template.is_active).length, hint: "مستخدمة في المتجر" },
          { label: "مقاطع محفوظة", value: data?.section_presets?.length || 0, hint: "إعدادات جاهزة للتطبيق" },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[272px_minmax(0,1fr)]">
        <Panel className="h-fit overflow-hidden">
          <PanelHeader title="أنواع الصفحات" description={`${types.length} نوع`} />
          <PageTypeList types={types} templates={templates} selected={type?.value} onSelect={setSelected} />
        </Panel>

        <div className="space-y-3">
          <Panel className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-display text-[15px] font-semibold text-foreground">{type?.label}</p>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">{type?.hint}</p>
              <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                القالب النشط: <span className="font-semibold text-foreground">{active?.name || "—"}</span>
                <span className="mx-1.5 opacity-40">·</span>
                {rows.length} قالب
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {active ? (
                <Button variant="outline" className="h-8 gap-1.5 text-[11.5px]" onClick={() => setEditing(active)}>
                  <Settings2 className="h-3.5 w-3.5" /> تخصيص النشط
                </Button>
              ) : null}
              {type?.value === "home" ? (
                <Button asChild variant="outline" className="h-8 gap-1.5 text-[11.5px]">
                  <Link to="/studio" search={{ surface: "home" }}>
                    <Pencil className="h-3.5 w-3.5" /> فتح المحرر
                  </Link>
                </Button>
              ) : null}
            </div>
          </Panel>

          {rows.length === 0 ? (
            <EmptyState
              icon={LayoutTemplate}
              title="لا قوالب لهذا النوع"
              description="أنشئ قالباً جديداً لتبدأ بترتيب مقاطع هذه الصفحة."
              action={
                <Button className="h-9 text-[12.5px]" onClick={() => createMutation.mutate()}>
                  <Plus className="h-4 w-4" /> قالب جديد
                </Button>
              }
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  busy={busy}
                  onActivate={() => activateMutation.mutate(template)}
                  onDuplicate={() => createMutation.mutate(template)}
                  onEdit={() => setEditing(template)}
                  onDelete={() => setDeleteTarget(template)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <TemplateEditDialog
        open={Boolean(editing)}
        onOpenChange={(value) => (value ? null : setEditing(null))}
        template={editing}
        saving={updateMutation.isPending}
        onSave={(payload) => updateMutation.mutate({ template_id: editing.id, ...payload })}
      />

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(value) => (value ? null : setDeleteTarget(null))}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف قالب «{deleteTarget?.name}»؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيُحذف هذا القالب نهائياً. القالب النشط لهذا النوع لا يتأثر.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deleteTarget.id)}
              className="gap-2 bg-destructive text-xs hover:bg-destructive/90"
            >
              <Trash2 className="h-3.5 w-3.5" /> حذف نهائي
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}