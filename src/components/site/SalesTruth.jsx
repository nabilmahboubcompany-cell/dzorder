import { ArrowDownRight, CheckCircle2, CircleDollarSign, PackageCheck, Truck } from "lucide-react";

const financeRows = [
  { label: "مبيعات الطلبات المسلّمة", value: "من الطلبات المسلّمة", icon: CheckCircle2 },
  { label: "مصاريف الإعلانات", value: "تُسجّل حسب حملتك", icon: CircleDollarSign },
  { label: "تكلفة المنتجات والتوصيل", value: "تُربط بالعمليات", icon: Truck },
  { label: "الربح الصافي", value: "بعد احتساب التكاليف", icon: ArrowDownRight },
];

const operationalRisks = [
  { title: "رقم لا يرد أو بيانات ناقصة", text: "طلب غير مؤكد قد يسبب تحضيراً وشحناً بلا نتيجة." },
  { title: "رفض عند التسليم", text: "يجب تسجيل الإرجاع وتحديث المخزون والتكلفة المرتبطة به." },
  { title: "الإعلان يجيب طلبات لا مبيعات", text: "تابع مسار الطلب من الإنشاء إلى التسليم بدل الاكتفاء بعدد الفورمات." },
  { title: "مستحقات شركة التوصيل غير واضحة", text: "افصل المبلغ المحصّل عن المبلغ المحوّل وتابع الرصيد المتبقي." },
];

export default function SalesTruth() {
  return (
    <section aria-label="لماذا DzOrder" className="border-y border-border bg-paper-2 py-20 lg:py-28">
      <div className="container-page grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">من الطلب إلى التحصيل</p>
            <h2 className="mt-4 font-display text-[clamp(1.9rem,4.4vw,3.1rem)] font-bold leading-[1.16] tracking-tight text-foreground">
              الطلبية ماشي بيعة…
              <br />
              حتى يوصل الكاش لحسابك
            </h2>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-muted-foreground">
              بين «اطلب الآن» والتحصيل كاين تأكيد، تحضير، شحن، تسليم وتسوية. DzOrder تجمع هذي المراحل وتربطها بسجل واحد.
            </p>

            <div className="mt-7 overflow-hidden rounded-lg border border-border bg-card">
              <div className="border-b border-border px-4 py-3">
                <p className="text-[12px] font-semibold text-foreground">دفتر المالية</p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">طريقة عرض مؤشرات متجرك — دون أرقام تجريبية</p>
              </div>
              <div className="divide-y divide-border px-4">
                {financeRows.map((line) => (
                  <div key={line.label} className="flex items-center justify-between gap-3 py-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <line.icon className="h-4 w-4 shrink-0 text-primary" />
                      <span className="text-[11.5px] text-muted-foreground">{line.label}</span>
                    </span>
                    <span className="shrink-0 text-[10.5px] font-medium text-foreground">{line.value}</span>
                  </div>
                ))}
              </div>
              <p className="border-t border-border bg-paper px-4 py-2 text-[10.5px] text-muted-foreground">
                الأرقام الفعلية تُحسب من بيانات متجرك وإدخالاتك المالية.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <p className="mb-3 text-[12px] font-semibold text-foreground">أين تضيع الأرباح عادةً؟</p>
          <ul className="border-t border-line-strong">
            {operationalRisks.map((risk) => (
              <li key={risk.title} className="grid grid-cols-[auto_1fr] gap-x-4 border-b border-border py-5 sm:gap-x-6 sm:py-6">
                <span className="mt-0.5 grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-primary">
                  <PackageCheck className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
                <div>
                  <h3 className="font-display text-[17px] font-semibold leading-snug text-foreground sm:text-[19px]">
                    {risk.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{risk.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-5 rounded-lg border border-primary/20 bg-accent px-4 py-3 text-[12.5px] font-medium leading-relaxed text-accent-foreground">
            رتّب الطلبات، المخزون، التوصيل، الفريق والمالية داخل منصة واحدة — وراقب كل مرحلة من مكانها.
          </p>
        </div>
      </div>
    </section>
  );
}
