import { FinancePanel, InventoryPanel, OrdersPanel } from "@/components/site/features/DeepDivePanels";

const rows = [
  {
    eyebrow: "الطلبات",
    title: "من رسالة فيسبوك… لطلب مؤكد في دقيقة",
    text: "كل طلب جديد يوصلك بإشعار، مع كل بيانات الزبون والمنتج والمصدر. المؤكد يتحول مباشرة لقائمة التحضير، والمرفوض يبقى مسجّل بسببه.",
    bullets: ["تأكيد بالهاتف مع سجل مكالمات", "دمج الطلبات المكررة", "طباعة وصل الشحن بعلامتك"],
    panel: OrdersPanel,
  },
  {
    eyebrow: "المخزون",
    title: "الكمية تنقص وحدها… والتنبيه يجيك قبل النفاد",
    text: "كل طلب مؤكد يخصم من المخزون، وكل إرجاع يرجّعه. جرّد بالباركود، أو بِع مباشرة من نقطة البيع — نفس الكمية تتحدّث في كل مكان.",
    bullets: ["حركات مخزون مسجّلة بالكامل", "باركود وأكواد بديلة", "نقطة بيع وورديات صندوق"],
    panel: InventoryPanel,
  },
  {
    eyebrow: "المالية",
    title: "تشوف الربح الصافي… ماشي رقم المبيعات",
    text: "المنصة تجمع مبيعاتك المسلّمة، تكلفة الشراء، التوصيل، ومصاريف الإعلان — وتعطيك ربح حقيقي لكل منتج، مع تسويات شركات التوصيل والسواق.",
    bullets: ["ربح لكل منتج وكل حملة", "محافظ ومصاريف وتسويات", "تصدير CSV وفواتير"],
    panel: FinancePanel,
  },
];

export default function FeatureDeepDive() {
  return (
    <section className="border-b border-border py-16 lg:py-24">
      <div className="container-page space-y-14 lg:space-y-24">
        {rows.map((row, index) => (
          <div key={row.eyebrow} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={index % 2 === 1 ? "lg:order-2" : undefined}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">{row.eyebrow}</p>
              <h2 className="mt-3 font-display text-[clamp(1.5rem,3.4vw,2.3rem)] font-bold leading-[1.2] tracking-tight text-foreground">
                {row.title}
              </h2>
              <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-muted-foreground">{row.text}</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {row.bullets.map((bullet) => (
                  <li
                    key={bullet}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium text-foreground"
                  >
                    {bullet}
                  </li>
                ))}
              </ul>
            </div>
            <div className={index % 2 === 1 ? "lg:order-1" : undefined}>
              <row.panel />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}