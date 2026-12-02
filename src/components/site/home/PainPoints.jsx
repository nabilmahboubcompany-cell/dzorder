import { Calculator, MessageSquareText, PackageX, Wallet } from "lucide-react";

const pains = [
  {
    icon: MessageSquareText,
    title: "طلباتك مفرّقة في كل بلاصة",
    text: "فيسبوك، إنستغرام، واتساب، ودفتر. طلب واحد ينسى = زبون ضاع، وتعليق سلبي في الصفحة.",
  },
  {
    icon: Calculator,
    title: "تبيع بزّاف… وما تعرفش ربحك",
    text: "تكلفة المنتج، التوصيل، والإعلان ما محسوبينش. تلقى راسك تخدم شهر كامل بلا ربح حقيقي.",
  },
  {
    icon: PackageX,
    title: "الرفض ياكل هامشك",
    text: "كل طلب مرفوض = منتج راجع + توصيل مخلّص + إعلان مدفوع. بلا تأكيد مسبق، الرقم يتضاعف.",
  },
  {
    icon: Wallet,
    title: "الكاش في اليد… والأرقام في الهوا",
    text: "السواق، شركات التوصيل، المستحقات والمصاريف: كل واحد في ورقة. ما تعرفش قداش عندك بالضبط.",
  },
];

export default function PainPoints() {
  return (
    <section aria-label="المشاكل التي يحلها DzOrder" className="border-t border-border bg-paper py-20 lg:py-28">
      <div className="container-page">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">المشكل</p>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.6vw,3.4rem)] font-bold leading-[1.14] tracking-tight text-foreground">
            المشكل ماشي في الإعلان…
            <br />
            المشكل في التنظيم
          </h2>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            أغلب البائعين ما يخسروش فلوس لأن المنتج خايب. يخسروها لأن الطلبات، المخزون، والكاش مفرّقين في ست
            بلايص، وكل بلاصة عندها نسختها من الحقيقة.
          </p>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          {pains.map((pain) => (
            <div key={pain.title} className="rounded-lg border border-border bg-card p-5 sm:p-6">
              <span className="grid h-9 w-9 place-items-center rounded-md bg-destructive/10 text-destructive">
                <pain.icon className="h-4 w-4" strokeWidth={1.8} />
              </span>
              <h3 className="mt-4 font-display text-[18px] font-semibold leading-snug text-foreground">
                {pain.title}
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{pain.text}</p>
            </div>
          ))}
        </div>

        <p className="mt-6 rounded-lg border border-primary/20 bg-accent px-5 py-4 text-[13.5px] font-medium leading-relaxed text-accent-foreground">
          DzOrder تجمع هذي الأربعة في مسار واحد: الطلب يدخل ← يتأكّد ← يتشحن ← يتحصّل ← يتحسب. وأنت تشوف كل خطوة
          باسم صاحبها.
        </p>
      </div>
    </section>
  );
}