import { useMemo, useState } from "react";
import { Percent, Wallet } from "lucide-react";
import { formatPrice } from "@/lib/plans";

export default function CommissionCalculator({ price }) {
  const [sales, setSales] = useState(1200000);
  const [rate, setRate] = useState(3);

  const { monthly, yearly, paybackDays } = useMemo(() => {
    const monthlyLoss = (sales * rate) / 100;
    return {
      monthly: Math.round(monthlyLoss),
      yearly: Math.round(monthlyLoss * 12),
      paybackDays: monthlyLoss > 0 ? Math.max(1, Math.round(price / (monthlyLoss / 30))) : 0,
    };
  }, [sales, rate, price]);

  return (
    <section className="border-t border-border bg-paper-2 py-14 lg:py-20">
      <div className="container-page grid gap-8 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:gap-14">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">قداش تخسر في العمولة؟</p>
          <h2 className="mt-3 font-display text-[clamp(1.7rem,3.8vw,2.7rem)] font-bold leading-[1.16] tracking-tight text-foreground">
            كل نسبة عمولة… تطلع من ربحك
          </h2>
          <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-muted-foreground">
            حرّك المؤشرات على حساب واقع متجرك: لو كنت تدفع نسبة على كل طلب، هذي هي الفلوس اللي تخرج كل سنة. في
            DzOrder النسبة هي 0% في كل الخطط.
          </p>

          <div className="mt-6 space-y-5 rounded-xl border border-border bg-card p-4">
            <label className="block">
              <span className="flex items-center justify-between text-[12.5px] font-medium text-foreground">
                <span className="flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5 text-primary" /> مبيعاتك الشهرية
                </span>
                <span className="num font-semibold">{formatPrice(sales)} دج</span>
              </span>
              <input
                type="range"
                min={300000}
                max={5000000}
                step={100000}
                value={sales}
                onChange={(event) => setSales(Number(event.target.value))}
                aria-label="مبيعاتك الشهرية بالدينار"
                className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-border accent-primary"
              />
            </label>

            <label className="block">
              <span className="flex items-center justify-between text-[12.5px] font-medium text-foreground">
                <span className="flex items-center gap-1.5">
                  <Percent className="h-3.5 w-3.5 text-primary" /> نسبة العمولة التي تدفعها
                </span>
                <span className="num font-semibold">{rate}%</span>
              </span>
              <input
                type="range"
                min={1}
                max={7}
                step={1}
                value={rate}
                onChange={(event) => setRate(Number(event.target.value))}
                aria-label="نسبة العمولة"
                className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-border accent-primary"
              />
            </label>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-rail p-6 text-white lg:p-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">تقدير افتراضي</p>

          <p className="mt-4 text-[12px] text-white/55">عمولة تخرج من جيبك كل سنة</p>
          <p className="num mt-1 font-display text-[clamp(2rem,5vw,2.9rem)] font-bold leading-none tracking-tight text-white">
            {formatPrice(yearly)} <span className="text-[13px] font-medium text-white/50">دج</span>
          </p>

          <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-[12px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-white/55">كل شهر</span>
              <span className="num font-semibold text-white/90">{formatPrice(monthly)} دج</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-white/55">مقعد DzOrder مدى الحياة</span>
              <span className="num font-semibold text-success">{formatPrice(price)} دج</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-white/55">يسترجع ثمنه في</span>
              <span className="num font-semibold text-white/90">
                {paybackDays > 0 ? `${paybackDays} يوماً` : "—"}
              </span>
            </div>
          </div>

          <p className="mt-4 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2.5 text-[11px] leading-relaxed text-white/55">
            الأرقام تقديرية حسب ما تدخله أنت — ليست نسبة أي منافس بعينه. في DzOrder عمولة الطلبات 0% دائماً.
          </p>
        </div>
      </div>
    </section>
  );
}