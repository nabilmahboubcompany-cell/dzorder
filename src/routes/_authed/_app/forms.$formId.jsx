import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, ExternalLink, FlaskConical, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "@/hooks/useWorkspace";
import { createTestOrder, getForm, saveForm } from "@/lib/forms-fns";
import { FORM_TYPES, resolveOrderForm } from "@/lib/order-form";
import { PageHeader, Panel } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import FormBuilder from "@/components/forms/FormBuilder";

export const Route = createFileRoute("/_authed/_app/forms/$formId")({
  component: FormBuilderPage,
});

function FormBuilderPage() {
  const { formId } = Route.useParams();
  const queryClient = useQueryClient();
  const { data: workspace } = useWorkspace();
  const fetchForm = useServerFn(getForm);
  const saveFn = useServerFn(saveForm);
  const testFn = useServerFn(createTestOrder);

  const { data, isLoading } = useQuery({ queryKey: ["form", formId], queryFn: () => fetchForm({ data: { form_id: formId } }) });

  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (!data) return;
    setDraft({
      name: data.name,
      type: data.type,
      slug: data.slug,
      description: data.description,
      definition: data.definition,
      settings: data.settings,
      thank_you: data.thank_you,
      is_active: data.is_active,
    });
  }, [data]);

  const save = useMutation({
    mutationFn: () =>
      saveFn({
        data: {
          id: formId,
          name: draft.name,
          type: draft.type,
          slug: draft.slug,
          description: draft.description,
          definition: draft.definition,
          settings: draft.settings,
          thank_you: draft.thank_you,
          is_active: draft.is_active,
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["form", formId] });
      queryClient.invalidateQueries({ queryKey: ["forms"] });
      toast.success("تم حفظ النموذج");
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const test = useMutation({
    mutationFn: () => testFn({ data: { form_id: formId } }),
    onSuccess: (result) => {
      toast.success(`تم إنشاء طلب تجريبي ${result.order_number}`);
    },
    onError: (error) => toast.error(error?.message || "تعذر إنشاء الطلب التجريبي"),
  });

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!data || !draft) {
    return (
      <Panel className="p-6 text-center">
        <p className="text-[14px] font-semibold text-foreground">النموذج غير موجود</p>
        <Button asChild variant="outline" className="mt-3">
          <Link to="/forms">رجوع للنماذج</Link>
        </Button>
      </Panel>
    );
  }

  const resolved = resolveOrderForm(draft.definition);
  const publicUrl = `/f/${draft.slug}`;
  const trackedKeys = ["name", "type", "slug", "description", "definition", "settings", "thank_you", "is_active"];
  const pickTracked = (source) => JSON.stringify(trackedKeys.map((key) => source?.[key] ?? null));
  const dirty = pickTracked(data) !== pickTracked(draft);

  return (
    <div>
      <Link to="/forms" className="mb-3 inline-flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground">
        <ArrowRight className="h-4 w-4" /> كل النماذج
      </Link>

      <PageHeader
        title={draft.name || "نموذج"}
        description={`رابط عام: ${publicUrl} — كل تعديل يُحفظ بزر «حفظ».`}
        action={
          <>
            <Button variant="outline" asChild className="gap-1.5">
              <a href={publicUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4" /> معاينة عامة
              </a>
            </Button>
            <Button
              variant="outline"
              onClick={() => test.mutate()}
              disabled={test.isPending}
              className="gap-1.5"
              title="ينشئ طلباً بعلامة تجريبية لا يُحسب في الإحصاءات"
            >
              {test.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlaskConical className="h-4 w-4" />}
              إرسال طلب تجريبي
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending} className="gap-1.5">
              {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              حفظ
            </Button>
          </>
        }
      />

      <Panel className="mb-4 p-3.5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label className="text-[12px]">اسم النموذج</Label>
            <Input
              value={draft.name}
              onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))}
              maxLength={80}
              className="h-9 text-[12.5px]"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">النوع</Label>
            <Select value={draft.type} onValueChange={(value) => setDraft((prev) => ({ ...prev, type: value }))}>
              <SelectTrigger className="h-9 text-[12.5px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FORM_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">الرابط (slug)</Label>
            <Input
              dir="ltr"
              value={draft.slug}
              onChange={(event) => setDraft((prev) => ({ ...prev, slug: event.target.value }))}
              maxLength={48}
              className="h-9 font-mono text-[12px]"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">الحالة</Label>
            <div className="flex h-9 items-center justify-between rounded-md border border-input px-3">
              <span className="text-[12px] text-muted-foreground">{draft.is_active ? "نشط" : "موقوف"}</span>
              <Switch
                checked={draft.is_active}
                onCheckedChange={(value) => setDraft((prev) => ({ ...prev, is_active: value }))}
              />
            </div>
          </div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
            <Label className="text-[12px]">صفحة الشكر</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                value={draft.thank_you?.title || ""}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, thank_you: { ...prev.thank_you, title: event.target.value } }))
                }
                maxLength={80}
                placeholder="عنوان صفحة الشكر"
                className="h-9 text-[12.5px]"
              />
              <Input
                value={draft.thank_you?.message || ""}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, thank_you: { ...prev.thank_you, message: event.target.value } }))
                }
                maxLength={300}
                placeholder="رسالة الشكر"
                className="h-9 text-[12.5px]"
              />
            </div>
          </div>
        </div>
      </Panel>

      <FormBuilder
        definition={draft.definition}
        onDefinition={(next) => setDraft((prev) => ({ ...prev, definition: next }))}
        settings={draft.settings}
        onSettings={(next) => setDraft((prev) => ({ ...prev, settings: next }))}
        store={workspace?.store || {}}
      />

      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        عدد الحقول الفعلي: {resolved.fields.length} — الخانات الأساسية لا تُحذف. الحقول المحسوبة للعرض فقط ولا تُحفظ كإجابة.
      </p>

      {dirty ? (
        <div className="dz-panel-3d sticky bottom-3 z-20 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-accent px-3 py-2">
          <p className="text-[12px] font-medium text-accent-foreground">لديك تغييرات غير محفوظة في النموذج</p>
          <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending} className="h-8 gap-1.5 text-[12px]">
            {save.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            حفظ الآن
          </Button>
        </div>
      ) : null}
    </div>
  );
}