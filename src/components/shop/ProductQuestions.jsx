import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { HelpCircle, Loader2, MessageSquareReply } from "lucide-react";
import { toast } from "sonner";
import { submitProductQuestion } from "@/lib/questions-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { storeT } from "@/lib/storefront-i18n";

// أسئلة وأجوبة المنتج: الزبون يسأل، والتاجر يجيب، والمنشور فقط يظهر.
export default function ProductQuestions({ store, product, questions = [] }) {
  const t = storeT(store);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ customer_name: "", phone: "", question: "" });
  const submit = useServerFn(submitProductQuestion);

  const mutation = useMutation({
    mutationFn: () =>
      submit({
        data: {
          slug: store.slug,
          product_id: product.id,
          customer_name: form.customer_name,
          phone: form.phone,
          question: form.question,
        },
      }),
    onSuccess: () => {
      toast.success("وصلنا سؤالك، سيظهر بعد مراجعة المتجر");
      setForm({ customer_name: "", phone: "", question: "" });
      setOpen(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر إرسال السؤال"),
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12.5px] text-black/55">
          {questions.length ? `${questions.length} سؤال منشور` : "لا أسئلة منشورة بعد — كن أول من يسأل."}
        </p>
        <Button type="button" variant="outline" size="sm" className="h-8 text-[11.5px]" onClick={() => setOpen((value) => !value)}>
          <HelpCircle className="h-3.5 w-3.5" /> {open ? t("cancel") : "اسأل عن المنتج"}
        </Button>
      </div>

      {open ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (form.customer_name.trim().length < 2 || form.phone.trim().length < 8 || form.question.trim().length < 5) {
              toast.error("أكمل اسمك ورقمك وسؤالك");
              return;
            }
            mutation.mutate();
          }}
          className="mt-3 rounded-xl border border-black/10 bg-white p-3"
        >
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-[11px]">اسمك</Label>
              <Input
                value={form.customer_name}
                maxLength={60}
                onChange={(event) => setForm({ ...form, customer_name: event.target.value })}
                className="h-8"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">{t("phone")}</Label>
              <Input
                dir="ltr"
                value={form.phone}
                maxLength={20}
                placeholder="0555000000"
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                className="h-8"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-[11px]">سؤالك</Label>
              <Textarea
                rows={2}
                maxLength={400}
                value={form.question}
                onChange={(event) => setForm({ ...form, question: event.target.value })}
                placeholder="مثال: هل يتوفر هذا المقاس باللون الأسود؟"
              />
            </div>
          </div>
          <Button
            type="submit"
            disabled={mutation.isPending}
            className="mt-2 h-9 w-full text-[12px] font-bold text-white hover:opacity-90"
            style={{ backgroundColor: "var(--shop-primary)" }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "إرسال السؤال"}
          </Button>
        </form>
      ) : null}

      <div className="mt-3 space-y-2.5">
        {questions.map((item) => (
          <div key={item.id} className="rounded-lg border border-black/[0.07] bg-white p-3">
            <p className="text-[12px] font-semibold text-black/80">{item.question}</p>
            <p className="mt-0.5 text-[10.5px] text-black/40">{item.customer_name}</p>
            {item.answer ? (
              <p className="mt-1.5 flex items-start gap-1.5 rounded-md bg-black/[0.03] px-2 py-1.5 text-[11.5px] leading-relaxed text-black/65">
                <MessageSquareReply className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: "var(--shop-primary)" }} />
                {item.answer}
              </p>
            ) : (
              <p className="mt-1 text-[10.5px] text-amber-700">بانتظار إجابة المتجر</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}