import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Clock, Mail, MapPin, MessageSquare } from "lucide-react";
import Alert from "@/components/ds/Alert";
import Button from "@/components/ds/Button";
import Card, { CardBody } from "@/components/ds/Card";
import Field from "@/components/ds/Field";
import { submitContactMessage } from "@/lib/contact-fns";

const SUBJECTS = [
  { value: "general", label: "سؤال عام" },
  { value: "sales", label: "الاشتراكات والأسعار" },
  { value: "support", label: "دعم فني" },
  { value: "billing", label: "الدفع والفواتير" },
  { value: "partnership", label: "شراكة أو تكامل" },
];

const EMPTY = { name: "", email: "", phone: "", subject: "general", message: "" };

export const Route = createFileRoute("/_site/contact")({
  head: () => ({
    meta: [
      { title: "اتصل بنا — DzOrder" },
      { name: "description", content: "تواصل مع فريق DzOrder: أسئلة المنصة، الاشتراكات، الدعم الفني، أو شراكة." },
      { property: "og:title", content: "اتصل بنا — DzOrder" },
    ],
    links: [{ rel: "canonical", href: "https://dzorder.base44.app/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const send = useServerFn(submitContactMessage);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({ status: "idle", message: "" });

  const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = "اكتب اسمك الكامل";
    if (form.message.trim().length < 10) next.message = "اكتب 10 أحرف على الأقل";
    if (!form.email.trim() && !form.phone.trim()) next.email = "أضف بريداً أو رقم هاتف للرد";
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "بريد إلكتروني غير صالح";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setState({ status: "loading", message: "" });
    try {
      await send({ data: { ...form, email: form.email.trim(), phone: form.phone.trim(), name: form.name.trim(), message: form.message.trim() } });
      setForm(EMPTY);
      setState({ status: "success", message: "وصلتنا رسالتك. سنرد على بريدك أو هاتفك خلال يوم عمل." });
    } catch (error) {
      setState({ status: "error", message: error?.message || "تعذر إرسال الرسالة، حاول مرة أخرى." });
    }
  };

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-primary">اتصل بنا</p>
        <h1 className="mt-3 font-display text-[clamp(1.7rem,1.3rem+1.6vw,2.4rem)] font-bold leading-tight text-foreground">
          كيف نقدر نساعدك؟
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
          اكتب لنا تفاصيل سؤالك، وسيصل إلى الفريق المناسب. للأسئلة السريعة عن الأسعار، راجع صفحة الباقات أولاً.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardBody className="p-5 sm:p-6">
            {state.status === "success" ? (
              <Alert tone="success" title="تم الإرسال" className="mb-5">
                {state.message}
              </Alert>
            ) : null}
            {state.status === "error" ? (
              <Alert tone="danger" title="لم تُرسل الرسالة" className="mb-5">
                {state.message}
              </Alert>
            ) : null}

            <form onSubmit={onSubmit} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="الاسم" required value={form.name} onChange={set("name")} error={errors.name} placeholder="محمد أمين" />
                <Field label="البريد الإلكتروني" type="text" value={form.email} onChange={set("email")} error={errors.email} placeholder="you@example.com" dir="ltr" />
                <Field label="رقم الهاتف" type="phone" value={form.phone} onChange={set("phone")} placeholder="05xx xx xx xx" hint="اختياري لكنه أسرع للرد" />
                <Field label="الموضوع" type="select" value={form.subject} onChange={set("subject")} options={SUBJECTS} />
              </div>
              <Field
                label="الرسالة"
                type="textarea"
                required
                rows={5}
                value={form.message}
                onChange={set("message")}
                error={errors.message}
                placeholder="اشرح سؤالك باختصار، وأضف رابط متجرك إن كان لديك."
              />
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11.5px] text-muted-foreground">لن نشارك بياناتك مع أي طرف ثالث.</p>
                <Button type="submit" loading={state.status === "loading"}>
                  إرسال الرسالة
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>

        <div className="space-y-4">
          {[
            { icon: Mail, title: "البريد", value: "contact@dzorder.dz", ltr: true },
            { icon: MessageSquare, title: "واتساب", value: "+213 000 00 00 00", ltr: true },
            { icon: MapPin, title: "المقر", value: "الجزائر العاصمة، الجزائر" },
            { icon: Clock, title: "أوقات الرد", value: "الأحد إلى الخميس، 9:00–17:00" },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3 rounded-[12px] border border-border bg-card p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-brand-50 text-brand-700">
                <item.icon className="h-4 w-4" strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] text-muted-foreground">{item.title}</p>
                <p className="mt-0.5 text-[13.5px] font-semibold text-foreground" dir={item.ltr ? "ltr" : undefined}>
                  {item.value}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}