import { useState } from "react";
import { Copy, Facebook, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { formatMoney } from "@/lib/constants";
import ProductQuestions from "@/components/shop/ProductQuestions";
import { cn } from "@/lib/utils";

// معلومات المنتج القابلة للطي + مشاركة المنتج.
export default function ProductInfoTabs({ product, store, variants = [], shippingPolicy, returnsPolicy, questions = [], t }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? window.location.href : "";
  const shareText = `${product.name} — ${store.name}`;

  const sizes = Array.from(new Set(variants.map((item) => item.size).filter(Boolean)));
  const colors = Array.from(new Set(variants.map((item) => item.color).filter(Boolean)));
  const specs = [
    ...(product.brand ? [{ label: "الماركة", value: product.brand }] : []),
    ...(sizes.length ? [{ label: "المقاسات", value: sizes.join(" · ") }] : []),
    ...(colors.length ? [{ label: "الألوان", value: colors.join(" · ") }] : []),
    ...(product.sku ? [{ label: "الرمز", value: product.sku }] : []),
    ...(product.custom_fields || []).map((field) => ({ label: field.name, value: field.value })),
  ];

  const freeThreshold = Number(store.free_delivery_threshold) || 0;
  const faq = [
    {
      q: "كم يستغرق التوصيل؟",
      a: "نوصّل إلى 58 ولاية، ويستغرق الطلب عادة من 2 إلى 5 أيام عمل حسب الولاية. تصلك مكالمة من فريقنا لتأكيد الطلب قبل الإرسال.",
    },
    {
      q: "كيف أدفع؟",
      a: "الدفع عند الاستلام فقط: تدفع نقداً عند وصول الطرد، ويمكنك معاينة المنتج قبل الدفع.",
    },
    ...(freeThreshold > 0
      ? [
          {
            q: "هل التوصيل مجاني؟",
            a: `التوصيل مجاني للطلبات من ${formatMoney(freeThreshold)} فما فوق.`,
          },
        ]
      : []),
    ...(returnsPolicy
      ? [{ q: "هل يمكنني الإرجاع؟", a: returnsPolicy }]
      : [{ q: "هل يمكنني الإرجاع؟", a: "تواصل معنا خلال 48 ساعة من الاستلام إن كان المنتج غير مطابق، ونرتّب الاستبدال أو الإرجاع." }]),
  ];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(t("link_copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("تعذر نسخ الرابط");
    }
  };

  return (
    <div className="container-page mt-8">
      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="rounded-2xl border border-black/[0.07] bg-white px-4 sm:px-5">
          <Accordion type="multiple" defaultValue={["description"]} className="w-full">
            <AccordionItem value="description" className="border-black/[0.07]">
              <AccordionTrigger className="text-[13.5px] font-bold text-black/85 hover:no-underline">
                {t("description")}
              </AccordionTrigger>
              <AccordionContent>
                {product.description ? (
                  <div
                    className="rich-text text-[12.5px] leading-7 text-black/65"
                    dangerouslySetInnerHTML={{ __html: product.description }}
                  />
                ) : (
                  <p className="text-[12.5px] leading-7 text-black/55">{product.short_description || "—"}</p>
                )}
              </AccordionContent>
            </AccordionItem>

            {specs.length ? (
              <AccordionItem value="specs" className="border-black/[0.07]">
                <AccordionTrigger className="text-[13.5px] font-bold text-black/85 hover:no-underline">
                  {t("specs_tab")}
                </AccordionTrigger>
                <AccordionContent>
                  <dl className="divide-y divide-black/[0.06]">
                    {specs.map((row, index) => (
                      <div key={`${row.label}-${index}`} className="flex items-start justify-between gap-4 py-2 text-[12px]">
                        <dt className="text-black/45">{row.label}</dt>
                        <dd className="text-end font-medium text-black/75">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </AccordionContent>
              </AccordionItem>
            ) : null}

            <AccordionItem value="shipping" className="border-black/[0.07]">
              <AccordionTrigger className="text-[13.5px] font-bold text-black/85 hover:no-underline">
                {t("shipping_policy")} / {t("returns_policy")}
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3 text-[12.5px] leading-7 text-black/65">
                  <p>{shippingPolicy || "توصيل إلى 58 ولاية عبر شركات توصيل موثوقة، والدفع عند الاستلام."}</p>
                  <p>{returnsPolicy || "يمكنك معاينة المنتج قبل الدفع، وتواصل معنا خلال 48 ساعة لأي مشكل."}</p>
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="faq" className="border-black/[0.07]">
              <AccordionTrigger className="text-[13.5px] font-bold text-black/85 hover:no-underline">
                أسئلة شائعة
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3">
                  {faq.map((item) => (
                    <div key={item.q}>
                      <p className="text-[12.5px] font-semibold text-black/80">{item.q}</p>
                      <p className="mt-1 text-[12px] leading-6 text-black/55">{item.a}</p>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="questions" className="border-0">
              <AccordionTrigger className="text-[13.5px] font-bold text-black/85 hover:no-underline">
                أسئلة وأجوبة
              </AccordionTrigger>
              <AccordionContent>
                <ProductQuestions store={store} product={product} questions={questions} />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        <div className="h-fit rounded-2xl border border-black/[0.07] bg-white p-4">
          <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-black/85">
            <Share2 className="h-4 w-4" /> {t("share_product")}
          </p>
          <div className="mt-3 grid gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`}
              target="_blank"
              rel="noreferrer"
              className="flex h-9 items-center justify-center gap-2 rounded-md bg-[#25D366] text-[12px] font-semibold text-white hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" /> {t("share_whatsapp")}
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
              target="_blank"
              rel="noreferrer"
              className="flex h-9 items-center justify-center gap-2 rounded-md bg-[#1877F2] text-[12px] font-semibold text-white hover:opacity-90"
            >
              <Facebook className="h-4 w-4" /> {t("share_facebook")}
            </a>
            <button
              type="button"
              onClick={copyLink}
              className={cn(
                "flex h-9 items-center justify-center gap-2 rounded-md border border-black/15 text-[12px] font-semibold text-black/70 hover:bg-black/[0.03]",
                copied && "border-emerald-300 text-emerald-700",
              )}
            >
              <Copy className="h-4 w-4" /> {t("copy_link")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}