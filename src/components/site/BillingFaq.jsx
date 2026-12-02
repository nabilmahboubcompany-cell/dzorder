import { useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  {
    q: "هل الأسعار بالدينار الجزائري؟",
    a: "نعم، كل الأسعار بالدينار الجزائري (دج) وتظهر في الفاتورة بالدينار دون تحويل عملة.",
  },
  {
    q: "هل هناك رسوم تفعيل أو رسوم خفية؟",
    a: "لا. تدفع قيمة الخطة فقط حسب المدة التي تختارها، والدفع المسبق يخفّض المجموع: 10% لثلاثة أشهر، 15% لستة، 20% لسنة.",
  },
  {
    q: "ماذا يحدث بعد انتهاء التجربة؟",
    a: "تبقى الطلبات تدخل إلى لوحتك ولا تتوقف، لكن أرقام هواتف الزبائن تبقى مخفية حتى تختار خطة وتفعّلها.",
  },
  {
    q: "كيف أغيّر خطتي؟",
    a: "من صفحة الاشتراك داخل لوحة التحكم. الترقية تُفعّل الخطة الأعلى، والتخفيض يُجدول ليُطبّق عند التجديد.",
  },
  {
    q: "هل أستطيع الإلغاء؟",
    a: "نعم، إلغاء التجديد التلقائي متاح في أي وقت، وتبقى خطتك فعّالة حتى نهاية المدة المدفوعة.",
  },
  {
    q: "كيف أصدّر بياناتي؟",
    a: "المنتجات والطلبات والزبائن تُصدّر إلى CSV من صفحاتها داخل لوحة التحكم.",
  },
];

/** أسئلة الفوترة في صفحة الأسعار — نفس نمط أسئلة الرئيسية. */
export default function BillingFaq() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <ul className="border-t border-line-strong">
      {ITEMS.map((item, index) => {
        const open = openIndex === index;
        return (
          <li key={item.q} className="border-b border-border">
            <button
              type="button"
              onClick={() => setOpenIndex(open ? -1 : index)}
              aria-expanded={open}
              className="flex w-full items-start justify-between gap-4 py-4 text-right"
            >
              <span className="font-display text-[15px] font-semibold leading-snug text-foreground">{item.q}</span>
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
  );
}