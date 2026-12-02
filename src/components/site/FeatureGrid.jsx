import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";

const FEATURE_IMAGE =
  "https://media.base44.com/images/public/6aff08308898e9b77946f83e/ed33bcd54_generated_image.png";

const groups = [
  {
    title: "البيع والجلب",
    items: [
      { title: "متجر باسمك", text: "رابط خاص، شعار وألوان، وقوالب جاهزة — بلا سطر كود." },
      { title: "صفحة هبوط لكل منتج", text: "صفحة بيع كاملة بفورم طلب قابل للتخصيص وحقول تختارها." },
      { title: "كوبونات وعروض", text: "نسبة أو مبلغ ثابت، بحد أدنى وعدد استعمالات وتاريخ انتهاء." },
      { title: "سلات متروكة", text: "الطلب اللي ما كمّلش يوصلك، ورسالة واتساب جاهزة لاسترجاعه." },
    ],
  },
  {
    title: "التشغيل اليومي",
    items: [
      { title: "تأكيد الطلبات", text: "قائمة مخصصة للتأكيد بالهاتف، مع سجل كامل لكل تغيير حالة." },
      { title: "فريق وصلاحيات", text: "أدوار للتأكيد والمتابعة والمخزون، وتوزيع الطلبات على كل عضو." },
      { title: "مخزون وباكود", text: "حركات، جرد، تنبيهات نقص، باركود، ونقطة بيع في نفس اللوحة." },
      { title: "توصيل وتتبّع", text: "كل شركات التوصيل، أسعار لكل ولاية، ووصولات بعلامتك." },
    ],
  },
  {
    title: "المال والنمو",
    items: [
      { title: "مالية ومحافظ", text: "المحصّل، المستحق، تسويات السواق والشركات، والمصاريف." },
      { title: "ربح لكل منتج", text: "تكلفة المنتج + التوصيل + الإعلان = ربح صافي حقيقي لكل منتج." },
      { title: "بكسل وتتبع", text: "Meta وTikTok Pixel مع احترام موافقة الكوكيز، بلا ازدواج في الأحداث." },
      { title: "إحصائيات حقيقية", text: "أفضل منتج، أهم ولاية، ونسب التأكيد والرفض لأي فترة." },
    ],
  },
];

export function FeatureGrid() {
  return (
    <section id="features" className="scroll-mt-20 border-t border-border bg-paper-2 py-20 lg:py-32">
      <div className="container-page grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <div className="animate-fade-up lg:sticky lg:top-24">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">المميزات</p>
            <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.4rem)] font-bold leading-[1.15] tracking-tight text-foreground">
              كل واش تحتاج…
              <br />
              بلا أدوات زايدة
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              أدوات مبنية على طريقة البيع الجزائرية: الدفع عند الاستلام، التأكيد بالهاتف، والتوصيل للمنزل أو المكتب —
              ماشي قوالب أجنبية مترجمة.
            </p>
            <div className="mt-8 overflow-hidden rounded-lg border border-border">
              <img
                src={FEATURE_IMAGE}
                alt="بائعة تغلّف طلباتها على طاولة خشبية"
                className="h-[300px] w-full object-cover sm:h-[380px]"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="space-y-8">
            {groups.map((group) => (
              <div key={group.title}>
                <div className="flex items-center gap-3">
                  <h3 className="font-display text-[13px] font-semibold uppercase tracking-[0.16em] text-foreground">
                    {group.title}
                  </h3>
                  <span className="h-px flex-1 bg-border" />
                </div>
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <li key={item.title} className="rounded-lg border border-border bg-card p-4">
                      <p className="flex items-start gap-2 font-display text-[15px] font-semibold text-foreground">
                        <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                        {item.title}
                      </p>
                      <p className="mt-1.5 ps-5 text-[12.5px] leading-relaxed text-muted-foreground">{item.text}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="mt-7 rounded-lg border border-border bg-card px-4 py-3 text-[12.5px] leading-relaxed text-muted-foreground">
            ومعاهم: ملفات الزبائن، التنبيهات الفورية، تصدير CSV، وأدوات إضافية تفتحها من نفس اللوحة.
          </p>

          <Link
            to="/features"
            className="group mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-foreground"
          >
            شوف كل المميزات بالتفصيل
            <ArrowLeft className="h-4 w-4 text-primary transition-transform group-hover:-translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}