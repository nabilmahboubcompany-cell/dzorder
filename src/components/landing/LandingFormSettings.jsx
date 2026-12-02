import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { FileText, Loader2, Unlink } from "lucide-react";
import { toast } from "sonner";
import { getForm, listForms } from "@/lib/forms-fns";
import OrderFormBuilder from "@/components/orders/OrderFormBuilder";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// The landing's order form. When the merchant picks a saved form from the
// builder, the page reads that definition on the server (single source of
// truth); the inline copy here only feeds the live editor preview.
export default function LandingFormSettings({ orderForm, onChange, store, formId = "", onFormId }) {
  const fetchForms = useServerFn(listForms);
  const fetchForm = useServerFn(getForm);
  const [loading, setLoading] = useState(false);

  const { data } = useQuery({ queryKey: ["forms"], queryFn: () => fetchForms() });
  const forms = data?.forms ?? [];
  const linked = forms.find((form) => form.id === formId);

  const pick = async (value) => {
    if (value === "__none__") {
      onFormId?.("");
      return;
    }
    setLoading(true);
    try {
      const form = await fetchForm({ data: { form_id: value } });
      if (!form) {
        toast.error("النموذج غير موجود");
        return;
      }
      onChange?.(form.definition);
      onFormId?.(value);
      toast.success("تم ربط النموذج بالصفحة");
    } catch (error) {
      toast.error(error?.message || "تعذر ربط النموذج");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-border bg-paper-2/60 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
            <FileText className="h-3.5 w-3.5" /> نموذج من الباني
          </p>
          <Link to="/forms" className="text-[11.5px] font-medium text-primary hover:underline">
            إدارة النماذج
          </Link>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <Select value={formId || "__none__"} onValueChange={pick} disabled={loading}>
            <SelectTrigger className="h-9 flex-1 text-[12px]">
              <SelectValue placeholder="فورم هذه الصفحة فقط" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">فورم هذه الصفحة فقط</SelectItem>
              {forms.map((form) => (
                <SelectItem key={form.id} value={form.id}>
                  {form.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {loading ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : null}
          {formId ? (
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="h-9 w-9"
              onClick={() => pick("__none__")}
              aria-label="فك الربط"
            >
              <Unlink className="h-3.5 w-3.5" />
            </Button>
          ) : null}
        </div>

        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          {linked
            ? `الصفحة تقرأ حقول «${linked.name}» مباشرة — أي تعديل في الباني يظهر هنا بعد الحفظ.`
            : "بدون ربط، تُحفظ الحقول داخل هذه الصفحة فقط. اربط نموذجاً لتوحيد الحقول عبر عدة صفحات."}
        </p>
      </div>

      <OrderFormBuilder orderForm={orderForm} onChange={onChange} store={store} />
    </div>
  );
}