import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { getPublicForm, submitPublicForm } from "@/lib/forms-fns";
import { customFields, resolveOrderForm, summaryLines, validateAnswers } from "@/lib/order-form";
import CustomOrderFields from "@/components/shop/CustomOrderFields";
import { FIELD_BASE, FIELD_HEIGHT } from "@/components/shop/order/theme";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/f/$slug")({
  loader: ({ params }) => getPublicForm({ data: { slug: params.slug } }),
  head: () => ({ meta: [{ title: "نموذج" }, { name: "robots", content: "noindex" }] }),
  component: PublicFormPage,
});

function PublicFormPage() {
  const { slug } = Route.useParams();
  const data = Route.useLoaderData();
  const submitFn = useServerFn(submitPublicForm);
  const [values, setValues] = useState({});
  const [contactHint, setContactHint] = useState("");
  const [done, setDone] = useState(null);
  const startedAt = useRef(Date.now());
  const sessionToken = useRef(
    typeof window === "undefined" ? "" : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`,
  );

  const mutation = useMutation({
    mutationFn: (payload) => submitFn({ data: payload }),
    onSuccess: (result) =>
      setDone(result.thank_you || { title: "تم الاستلام", message: resolveOrderForm(data?.definition).success_message }),
    onError: (error) => toast.error(error?.message || "تعذر إرسال النموذج"),
  });

  if (!data) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-foreground">النموذج غير متاح</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">تحقق من الرابط أو تواصل مع المتجر.</p>
        <Link to="/" className="mt-6 inline-flex rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">
          العودة للرئيسية
        </Link>
      </div>
    );
  }

  const form = resolveOrderForm(data.definition);
  const fields = customFields(form);
  const lines = summaryLines(form, values, { quantity: 1, price: 0, delivery: 0 });

  const submit = (event) => {
    event.preventDefault();
    const checked = validateAnswers(form, fields.map((field) => ({ key: field.key, value: values[field.key] ?? field.default_value ?? "" })));
    if (!checked.ok) {
      toast.error(checked.error);
      return;
    }
    mutation.mutate({
      slug,
      answers: checked.answers,
      contact_hint: contactHint,
      elapsed_ms: Date.now() - startedAt.current,
      session_token: sessionToken.current,
      referrer: typeof window === "undefined" ? "" : document.referrer,
    });
  };

  if (done) {
    return (
      <div className="container-page max-w-lg py-20 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-accent text-accent-foreground">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold text-foreground">{done.title}</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{done.message}</p>
        {data.store?.slug ? (
          <Link
            to="/shop/$slug"
            params={{ slug: data.store.slug }}
            className="mt-6 inline-flex rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
          >
            زيارة المتجر
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <div className="container-page max-w-2xl py-10 sm:py-14">
      <div className="mb-6 text-center">
        {data.store?.logo_url ? (
          <img src={data.store.logo_url} alt={data.store.name} className="mx-auto mb-3 h-12 w-auto object-contain" />
        ) : null}
        <h1 className="font-display text-2xl font-bold text-foreground">{form.title}</h1>
        {form.subtitle ? <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{form.subtitle}</p> : null}
        <span className="mt-2 inline-flex items-center gap-1 text-[11.5px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" /> {data.store?.name || ""}
        </span>
      </div>

      <form onSubmit={submit} className="rounded-lg border border-border bg-card p-4 sm:p-6">
        <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
          <input
            tabIndex={-1}
            autoComplete="off"
            value={contactHint}
            onChange={(event) => setContactHint(event.target.value)}
            placeholder="اتركه فارغاً"
          />
        </div>

        <CustomOrderFields
          fields={fields}
          values={values}
          onChange={(key, value) => setValues((prev) => ({ ...prev, [key]: value }))}
          requiredMark={form.required_mark}
          spacing={form.spacing}
        />

        {lines.length ? (
          <div className="mt-4 rounded-md border border-border bg-paper-2 p-3">
            <p className="text-[11.5px] font-semibold text-foreground">ملخص</p>
            <ul className="mt-1.5 space-y-1">
              {lines.map((line) => (
                <li key={line.label} className="flex items-center justify-between gap-2 text-[12px] text-muted-foreground">
                  <span>{line.label}</span>
                  <span className="font-medium text-foreground">{line.value}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={mutation.isPending}
          className={cn(
            FIELD_BASE,
            FIELD_HEIGHT,
            "mt-5 flex w-full items-center justify-center gap-2 bg-primary text-[13.5px] font-bold text-primary-foreground disabled:opacity-60",
          )}
        >
          {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {form.submit_text}
        </button>
        {form.note ? <p className="mt-2 text-center text-[11.5px] text-muted-foreground">{form.note}</p> : null}
      </form>
    </div>
  );
}