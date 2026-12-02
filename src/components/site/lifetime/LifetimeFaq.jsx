import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  {
    q: "واش معناها «مدى الحياة» بالضبط؟",
    a: "تدفع مرة واحدة، ويبقى اشتراكك فعّالاً بلا تاريخ انتهاء ولا تجديد ولا تذكير دفع — ما دامت المنصة تعمل.",
  },
  {
    q: "واش ندخل في تجربة 7 أيام؟",
    a: "لا. عرض مدى الحياة ما فيهش تجربة: بعد الدفع يتفعّل اشتراكك مدى الحياة مباشرة، وأي مدة تجربة سابقة تُلغى ولا تُحسب.",
  },
  {
    q: "واش معناها «بلا حدود»؟",
    a: "بلا سقف على الطلبيات، أعضاء الفريق، المتاجر، الأصناف، صفحات الهبوط، والكوبونات. كل الميزات مفتوحة بلا ترقية.",
  },
  {
    q: "واش يصير إذا كملوا 200 مقعد؟",
    a: "يُغلق العرض نهائياً وترجع الخطط الشهرية هي المتاحة. ما نزيدوش مقاعد ولا نفتحوه من جديد.",
  },
  {
    q: "كيفاش نخلّص؟",
    a: "من صفحة إتمام الاشتراك: بطاقة CIB أو الذهبية عبر SlickPay عند تفعيلها، أو تحويل CCP / Baridimob مع إرسال إثبات الدفع.",
  },
  {
    q: "واش نحتاج متجر باش نحجز مقعدي؟",
    a: "نعم. التسجيل وإنشاء المتجر يأخذ دقيقة، وبعدها تكمل الدفع ويتفعّل اشتراكك على متجرك مباشرة.",
  },
  {
    q: "واش ينجم يرتفع السعر عليّ بعد؟",
    a: "لا. ما كاينش تجديد على هذا العرض، فالسعر الذي دفعته اليوم هو آخر ما تدفعه، وأي زيادة مستقبلية تخصّ الخطط الشهرية وحدها.",
  },
  {
    q: "وإذا ما ناسبنيش؟",
    a: "اقرأ سياسة الاسترجاع قبل الدفع، وفريق الدعم يجاوبك على أي سؤال بالعربية قبل ما تحجز مقعدك — بلا استعجال.",
  },
];

export default function LifetimeFaq() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section className="border-t border-border bg-card py-16 lg:py-24">
      <div className="container-page grid gap-8 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">أسئلة العرض</p>
            <h2 className="mt-4 font-display text-[clamp(1.8rem,4vw,2.8rem)] font-bold leading-[1.15] tracking-tight text-foreground">
              قبل ما تحجز… اقرأ هذا
            </h2>
            <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
              عندك سؤال آخر؟ تواصل معنا قبل الدفع وسنجيبك بالعربية.
            </p>
            <Link to="/refund" className="mt-4 inline-flex text-[12.5px] font-semibold text-primary hover:underline">
              سياسة الاسترجاع
            </Link>
          </div>
        </div>

        <div className="lg:col-span-8">
          <ul className="border-t border-line-strong">
            {items.map((item, index) => {
              const open = openIndex === index;
              return (
                <li key={item.q} className="border-b border-border">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(open ? -1 : index)}
                    aria-expanded={open}
                    className="flex w-full items-start justify-between gap-4 py-4 text-right"
                  >
                    <span className="font-display text-[16px] font-semibold leading-snug text-foreground sm:text-[17px]">
                      {item.q}
                    </span>
                    <Plus
                      className={cn(
                        "mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-240",
                        open && "rotate-45 text-primary",
                      )}
                      strokeWidth={1.75}
                    />
                  </button>
                  <div
                    className={cn(
                      "grid overflow-hidden transition-all duration-240",
                      open ? "grid-rows-[1fr] pb-4 opacity-100" : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <p className="min-h-0 max-w-xl text-[13px] leading-relaxed text-muted-foreground">{item.a}</p>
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