import { BarChart3, Package, PhoneCall, ShoppingBag, Truck, Wallet } from "lucide-react";

const steps = [
  {
    icon: ShoppingBag,
    title: "الطلب يدخل وحدو",
    text: "متجرك أو صفحة الهبوط تستقبل الطلب بلا حساب، أو تسجّله من محادثة في ثوانٍ — كلش في قائمة واحدة.",
    tag: "متجر + صفحات هبوط",
  },
  {
    icon: PhoneCall,
    title: "أكّد قبل ما تشحن",
    text: "قائمة تأكيد مرتّبة حسب الأولوية، فريقك يعيّط ويأكّد، وكل مكالمة وكل تغيير مسجّل باسم صاحبه.",
    tag: "تقليل الرفض",
  },
  {
    icon: Package,
    title: "اطبع وجهّز",
    text: "المخزون يخصم وحدو عند التأكيد، ويستّرجع عند الإلغاء، وتنبيه يوصلك قبل ما يخلص المنتج.",
    tag: "مخزون + وصولات",
  },
  {
    icon: Truck,
    title: "شحن بتتبّع",
    text: "اختر الشركة، سجّل رقم التتبع، واطبع الوصل باسم متجرك — بلا ما تفتح موقع الشركة.",
    tag: "شركات + تتبّع",
  },
  {
    icon: Wallet,
    title: "حصّل وسوّي",
    text: "كل دينار محصّل يتسجّل، مع مستحقاتك عند كل شركة وتسوية واضحة مع كل سائق.",
    tag: "كاش + تسويات",
  },
  {
    icon: BarChart3,
    title: "شوف ربحك الحقيقي",
    text: "إيرادات، مصاريف، إعلانات، وتكلفة منتجات — الربح الصافي لأي فترة تختارها، بلا حسابات في الورق.",
    tag: "مالية + تقارير",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 border-t border-border bg-background py-20 lg:py-28">
      <div className="container-page">
        <div className="max-w-2xl animate-fade-up">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">كيف يخدم</p>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.4rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            مسار واحد، من الطلب حتى الكاش
          </h2>
          <p className="mt-4 text-[14.5px] leading-relaxed text-muted-foreground">
            ست محطات يمرّ بها كل طلب داخل DzOrder، وكل واحدة مسجّلة ومرئية لك وللفريق — بلا ملفات إكسل ولا تنقّل
            بين مواقع.
          </p>
        </div>

        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="group relative overflow-hidden rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/35"
            >
              <span className="num pointer-events-none absolute -top-2 start-4 font-display text-[54px] font-bold leading-none text-line">
                {index + 1}
              </span>
              <div className="relative">
                <span className="grid h-9 w-9 place-items-center rounded-md bg-accent text-accent-foreground">
                  <step.icon className="h-4 w-4" strokeWidth={1.8} />
                </span>
                <h3 className="mt-3.5 font-display text-[17px] font-semibold text-foreground">{step.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{step.text}</p>
                <span className="mt-3 inline-flex rounded-full border border-border bg-paper px-2.5 py-1 text-[10.5px] font-medium text-muted-foreground">
                  {step.tag}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}