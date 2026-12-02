import { Link, createFileRoute } from "@tanstack/react-router";
import { Boxes, ChartNoAxesColumn, ShieldCheck, Truck } from "lucide-react";
import Card, { CardBody } from "@/components/ds/Card";
import { colors } from "@/lib/design-tokens";

export const Route = createFileRoute("/_site/about")({
  head: () => ({
    meta: [
      { title: "من نحن — DzOrder" },
      { name: "description", content: "DzOrder منصة جزائرية بُنيت مع البائعين على فيسبوك وإنستغرام: طلبات، مخزون، توصيل، سواق، ومالية في مكان واحد." },
      { property: "og:title", content: "من نحن — DzOrder" },
    ],
    links: [{ rel: "canonical", href: "https://dzorder.base44.app/about" }],
  }),
  component: AboutPage,
});

const VALUES = [
  { icon: Boxes, title: "أدوات تُستخدم يومياً", text: "كل شاشة صُممت لتُفتح صباحاً وتُغلق مساءً: لا إعدادات زائدة ولا خطوات لا تحتاجها." },
  { icon: Truck, title: "التوصيل جزء من الحساب", text: "سعر البيت والمكتب، شركات التوصيل، والسواق داخل نفس النظام، لأن التوصيل ليس ملحقاً." },
  { icon: ChartNoAxesColumn, title: "أرقام صادقة", text: "الربح الصافي، المرتجعات، وتكلفة الإعلان أمامك مباشرة، بلا تجميل." },
];

const NUMBERS = [
  { value: "58", label: "ولاية مدعومة" },
  { value: "7", label: "أيام تجربة بلا بطاقة" },
  { value: "1", label: "لوحة لكل عملياتك" },
  { value: "100%", label: "واجهة عربية" },
];

function AboutPage() {
  return (
    <div>
      <section className="border-b border-border bg-navy-950 text-white">
        <div className="container-page py-16 sm:py-20">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-brand-300">من نحن</p>
          <h1 className="mt-3 max-w-2xl font-display text-[clamp(1.9rem,1.4rem+2vw,2.9rem)] font-bold leading-tight">
            بُنيت مع البائعين، لا لهم
          </h1>
          <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-navy-300">
            بدأت DzOrder من مشكلة يومية: بائع يدير طلباته في دفاتر ورسائل، ويحسب ربحه في نهاية الشهر ليكتشف أنه خسر.
            بنينا منصة تجمع الطلب، المخزون، التوصيل، والمالية في مسار واحد واضح.
          </p>
        </div>
      </section>

      <section className="container-page py-14">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NUMBERS.map((item) => (
            <div key={item.label} className="rounded-[12px] border border-border bg-card p-5">
              <p className="num font-display text-[28px] font-bold leading-none text-foreground">{item.value}</p>
              <p className="mt-2 text-[12.5px] text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page pb-14">
        <h2 className="font-display text-[20px] font-semibold text-foreground">ما نؤمن به</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {VALUES.map((value) => (
            <Card key={value.title}>
              <CardBody className="p-5">
                <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-brand-50 text-brand-700">
                  <value.icon className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <h3 className="mt-4 font-display text-[15px] font-semibold text-foreground">{value.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{value.text}</p>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>

      <section className="container-page pb-16">
        <div
          className="flex flex-col items-start justify-between gap-4 rounded-[14px] p-6 sm:flex-row sm:items-center sm:p-8"
          style={{ backgroundColor: colors.primary[900] }}
        >
          <div>
            <h2 className="font-display text-[19px] font-semibold text-white">جرّب المنصة على طلباتك الحقيقية</h2>
            <p className="mt-1.5 text-[13px] text-brand-100">سبعة أيام، بلا بطاقة بنكية، وبلا التزام.</p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/register"
              className="inline-flex h-10 items-center rounded-[10px] bg-white px-4 text-[13.5px] font-semibold text-brand-800 hover:bg-brand-50"
            >
              إنشاء متجر
            </Link>
            <Link
              to="/contact"
              className="inline-flex h-10 items-center rounded-[10px] border border-white/25 px-4 text-[13.5px] font-semibold text-white hover:bg-white/10"
            >
              تحدث إلينا
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}