import { useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const fallbackFaqs = [
  {
    q: "هل أحتاج بطاقة بنكية للبدء؟",
    a: "لا. تبدأ بتجربة مجانية لمدة 7 أيام بدون أي وسيلة دفع. بعدها تختار الخطة المناسبة إذا أردت المتابعة.",
  },
  {
    q: "هل يمكنني استقبال الطلبات من فيسبوك وإنستغرام؟",
    a: "نعم. يمكنك إدخال الطلبات يدوياً من المحادثات، أو مشاركة رابط متجرك ليطلب الزبون بنفسه وتصل الطلب إلى لوحتك تلقائياً.",
  },
  {
    q: "كيف يتم حساب الربح؟",
    a: "يعتمد النظام على سعر الشراء المسجّل لكل منتج، ومصاريف التوصيل والإعلانات التي تضيفها. الربح المتوقع يخص الطلبات غير المسلّمة، والربح المحقق يخص الطلبات المسلّمة فقط.",
  },
  {
    q: "هل بياناتي ومخزوني منفصلة عن باقي البائعين؟",
    a: "نعم تماماً. كل بائع يرى متجره ومنتجاته وطلباته وزبائنه فقط، والوصول محمي على مستوى قاعدة البيانات.",
  },
  {
    q: "هل يعمل على الهاتف؟",
    a: "نعم، الواجهة مصممة لتعمل بسلاسة على الهاتف واللوحي والحاسوب.",
  },
  {
    q: "هل تدعمون الدفع الإلكتروني؟",
    a: "الدفع عند الاستلام متاح دائماً، ويمكنك تفعيل الدفع الإلكتروني عبر البطاقة الذهبية وCIB من إعدادات متجرك ليختار الزبون ما يناسبه.",
  },
];

const MIN_QUESTIONS = 6;

// أسئلة الصفحة: ما نشره المالك من قاعدة البيانات أولاً، ثم الأسئلة الافتراضية
// التي لا تتكرر — حتى لا تقل الصفحة عن ستة أسئلة أبداً.
function mergeFaqs(items) {
  const list = (Array.isArray(items) ? items : []).filter((item) => item?.q);
  const seen = new Set(list.map((item) => item.q));
  const extras = fallbackFaqs.filter((item) => !seen.has(item.q));
  return [...list, ...extras].slice(0, Math.max(MIN_QUESTIONS, list.length));
}

export function FaqSection({ items = [] }) {
  const [openIndex, setOpenIndex] = useState(0);
  const faqs = mergeFaqs(items);

  return (
    <section id="faq" className="scroll-mt-20 border-t border-border bg-paper-2 py-20 lg:py-32">
      <div className="container-page grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">الأسئلة الشائعة</p>
            <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.15] tracking-tight text-foreground">
              عندك سؤال؟ عندنا جواب
            </h2>
            <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-muted-foreground">
              إذا لم تجد ما تبحث عنه، تواصل معنا وسنجيبك بالعربية.
            </p>
          </div>
        </div>

        <div className="lg:col-span-8">
          <ul className="border-t border-line-strong">
            {faqs.map((faq, index) => {
              const open = openIndex === index;
              return (
                <li key={faq.q} className="border-b border-border">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(open ? -1 : index)}
                    aria-expanded={open}
                    className="flex w-full items-start justify-between gap-4 py-5 text-right"
                  >
                    <span className="font-display text-[18px] font-semibold leading-snug text-foreground sm:text-[20px]">
                      {faq.q}
                    </span>
                    <Plus
                      className={cn(
                        "mt-0.5 h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-240",
                        open && "rotate-45 text-primary",
                      )}
                      strokeWidth={1.5}
                    />
                  </button>
                  <div
                    className={cn(
                      "grid overflow-hidden transition-all duration-240",
                      open ? "grid-rows-[1fr] pb-5 opacity-100" : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <p className="min-h-0 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{faq.a}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}