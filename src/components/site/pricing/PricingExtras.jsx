import { Link } from "@tanstack/react-router";
import { ArrowLeft, BarChart3, Package, PhoneCall, ShoppingBag, Truck, Users } from "lucide-react";

const INCLUDED = [
  { icon: ShoppingBag, title: "متجر وصفحات هبوط", text: "رابط خاص، قوالب، وفورم طلب بلا حساب." },
  { icon: PhoneCall, title: "طلبات وتأكيد", text: "قائمة تأكيد، سجل مكالمات، وتوزيع على الفريق." },
  { icon: Package, title: "مخزون ونقطة بيع", text: "حركات، جرد، باركود، وتنبيه نقص." },
  { icon: Truck, title: "توصيل وتتبّع", text: "كل الشركات، أسعار الولايات، ووصولات." },
  { icon: BarChart3, title: "مالية وربح", text: "محافظ، تسويات، وربح صافي لكل منتج." },
  { icon: Users, title: "فريق وصلاحيات", text: "أدوار واضحة، وكل واحد يشوف واش يخصّو." },
];

export function IncludedBand() {
  return (
    <section className="border-t border-border bg-card py-12 lg:py-14">
      <div className="container-page">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
          كل الخطط فيها هذي
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {INCLUDED.map((item) => (
            <div key={item.title} className="rounded-lg border border-border bg-paper p-3.5">
              <span className="grid h-8 w-8 place-items-center rounded-md bg-accent text-accent-foreground">
                <item.icon className="h-4 w-4" strokeWidth={1.8} />
              </span>
              <p className="mt-2.5 font-display text-[13px] font-semibold text-foreground">{item.title}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const FITS = [
  {
    tag: "تبدأ اليوم",
    title: "Starter",
    price: "1,900",
    text: "لأول 100 طلب في الشهر: متجر، طلبات، مخزون، وتوصيل — تكفي باش تنظّم البداية.",
    slug: "starter",
  },
  {
    tag: "تبيع بانتظام",
    title: "Basic أو Advanced",
    price: "4,900",
    text: "إذا عندك فريق يخدم معاك وطلبات كل يوم، هذي الخطط تفتح التأكيد والتقارير والصلاحيات.",
    slug: "basic",
  },
  {
    tag: "حجم كبير",
    title: "خطة مخصصة",
    price: "من 29,000",
    text: "أكثر من 3,000 طلب في الشهر، متاجر متعددة، أو احتياج خاص — نبنيوها على قياسك.",
    slug: null,
  },
];

export function PlanFitGuide() {
  return (
    <section className="border-t border-border py-14 lg:py-20">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">أي خطة تناسبك</p>
          <h2 className="mt-4 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            ابدأ من حجمك اليوم، وترقّى وقت ما تكبر
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            ما تحتاجش تعرف كل التفاصيل: اختر حسب عدد الطلبات اللي تخدمها في الشهر. الترقية والتخفيض متاحين في أي وقت.
          </p>
        </div>

        <div className="mt-8 grid gap-3 lg:grid-cols-3">
          {FITS.map((fit) => (
            <div key={fit.title} className="dz-panel-3d flex flex-col rounded-lg border border-border bg-card p-5">
              <span className="w-fit rounded-full bg-accent px-2.5 py-1 text-[10.5px] font-medium text-accent-foreground">
                {fit.tag}
              </span>
              <h3 className="mt-3 font-display text-[18px] font-semibold text-foreground">{fit.title}</h3>
              <p className="num mt-1 text-[13px] font-semibold text-muted-foreground">{fit.price} دج / شهرياً</p>
              <p className="mt-2 flex-1 text-[12.5px] leading-relaxed text-muted-foreground">{fit.text}</p>
              {fit.slug ? (
                <Link
                  to="/plans/$planSlug"
                  params={{ planSlug: fit.slug }}
                  className="mt-4 inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-line-strong text-[12px] font-semibold text-foreground transition-colors hover:bg-paper-2"
                >
                  تفاصيل {fit.title}
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link
                  to="/custom-plan"
                  className="mt-4 inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-line-strong text-[12px] font-semibold text-foreground transition-colors hover:bg-paper-2"
                >
                  اطلب عرضاً مخصصاً
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}