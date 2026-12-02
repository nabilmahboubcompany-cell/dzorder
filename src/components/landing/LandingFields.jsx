import { Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import LandingFormSettings from "@/components/landing/LandingFormSettings";
import ImageUploader from "@/components/media/ImageUploader";

export default function LandingFields({ form, update, product }) {
  const setBenefit = (index, value) => {
    const next = [...form.benefits];
    next[index] = value;
    update("benefits", next);
  };

  const setFaq = (index, key, value) => {
    const next = form.faq.map((item, i) => (i === index ? { ...item, [key]: value } : item));
    update("faq", next);
  };

  return (
    <div className="space-y-4">
      <Card className="border-navy-100">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">العنوان والوصف</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label>العنوان الرئيسي</Label>
            <Input
              value={form.headline}
              onChange={(event) => update("headline", event.target.value)}
              placeholder={product.name}
            />
          </div>
          <div className="space-y-1.5">
            <Label>العنوان الفرعي</Label>
            <Input
              value={form.subheadline}
              onChange={(event) => update("subheadline", event.target.value)}
              placeholder="جملة قصيرة تشرح فائدة المنتج"
            />
          </div>
          <div className="space-y-1.5">
            <Label>الوصف التفصيلي</Label>
            <Textarea
              rows={5}
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              placeholder={product.description || "اكتب تفاصيل المنتج، طريقة الاستخدام، المقاسات…"}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-navy-100">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">صور الصفحة</CardTitle>
        </CardHeader>
        <CardContent>
          <ImageUploader
            value={form.images}
            onChange={(next) => update("images", next)}
            max={6}
            hint="حتى 6 صور — الأولى تظهر كبيرة في أعلى صفحة الهبوط."
          />
        </CardContent>
      </Card>

      <Card className="border-navy-100">
        <CardHeader className="flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">المزايا</CardTitle>
          {form.benefits.length < 8 ? (
            <button
              type="button"
              onClick={() => update("benefits", [...form.benefits, ""])}
              className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> إضافة ميزة
            </button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-2">
          {form.benefits.length === 0 ? (
            <p className="text-xs text-navy-400">أضف مزايا قصيرة تظهر كنقاط تحت الصور.</p>
          ) : (
            form.benefits.map((benefit, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input value={benefit} onChange={(event) => setBenefit(index, event.target.value)} placeholder="توصيل سريع 48 ولاية" />
                <button
                  type="button"
                  onClick={() => update("benefits", form.benefits.filter((_, i) => i !== index))}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-navy-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="حذف"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="border-navy-100">
        <CardHeader className="flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">الأسئلة الشائعة</CardTitle>
          {form.faq.length < 8 ? (
            <button
              type="button"
              onClick={() => update("faq", [...form.faq, { question: "", answer: "" }])}
              className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> إضافة سؤال
            </button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3">
          {form.faq.length === 0 ? (
            <p className="text-xs text-navy-400">أجب على أسئلة زبائنك المتكررة لزيادة الثقة.</p>
          ) : (
            form.faq.map((item, index) => (
              <div key={index} className="rounded-xl border border-navy-100 p-2.5">
                <div className="flex items-center gap-2">
                  <Input
                    value={item.question}
                    onChange={(event) => setFaq(index, "question", event.target.value)}
                    placeholder="السؤال"
                  />
                  <button
                    type="button"
                    onClick={() => update("faq", form.faq.filter((_, i) => i !== index))}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-navy-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="حذف"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <Textarea
                  rows={2}
                  className="mt-2"
                  value={item.answer}
                  onChange={(event) => setFaq(index, "answer", event.target.value)}
                  placeholder="الجواب"
                />
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="border-navy-100">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">الدعوة والملاحظات</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>نص زر الطلب</Label>
            <Input value={form.cta_text} onChange={(event) => update("cta_text", event.target.value)} placeholder="اطلب الآن" />
          </div>
          <div className="space-y-1.5">
            <Label>ملاحظة التوصيل</Label>
            <Input
              value={form.delivery_text}
              onChange={(event) => update("delivery_text", event.target.value)}
              placeholder="التوصيل لكل الولايات خلال 48 ساعة"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>ملاحظة الضمان</Label>
            <Input
              value={form.guarantee_text}
              onChange={(event) => update("guarantee_text", event.target.value)}
              placeholder="الدفع عند الاستلام — لا تدفع قبل أن ترى المنتج"
            />
          </div>
          <div className="flex items-center justify-between rounded-lg bg-navy-50 px-3 py-2.5 sm:col-span-2">
            <div>
              <p className="text-sm text-navy-700">الصفحة منشورة</p>
              <p className="text-[11px] text-navy-400">أوقفها لإخفاء الرابط عن الزبائن</p>
            </div>
            <Switch checked={form.is_published} onCheckedChange={(value) => update("is_published", value)} />
          </div>
        </CardContent>
      </Card>

      <LandingFormSettings
        orderForm={form.order_form}
        onChange={(next) => update("order_form", next)}
        formId={form.form_id}
        onFormId={(next) => update("form_id", next)}
      />
    </div>
  );
}