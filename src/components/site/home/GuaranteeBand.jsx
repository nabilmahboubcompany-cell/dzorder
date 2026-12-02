import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Download, Lock, Wallet } from "lucide-react";

const promises = [
  {
    icon: Wallet,
    title: "ما تخلصش حتى تقرّر",
    text: "7 أيام كاملة بكل الميزات، بلا بطاقة بنكية وبلا التزام. تقرّر بعد ما تشوف لوحتك عامرة.",
  },
  {
    icon: Download,
    title: "بياناتك تبقى ديالك",
    text: "منتجاتك، طلباتك، وزبائنك تصدّرهم إلى CSV في أي وقت. ما تحتاجش إذن من أحد.",
  },
  {
    icon: Lock,
    title: "كل بائع في عالمه",
    text: "متجرك، مخزونك، وزبائنك معزولين تماماً عن باقي البائعين على مستوى قاعدة البيانات.",
  },
];

export default function GuaranteeBand() {
  return (
    <section className="border-t border-border bg-paper-2 py-20 lg:py-28">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">بلا مخاطرة</p>
          <h2 className="mt-4 font-display text-[clamp(1.9rem,4.4vw,3.2rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            جرّب المنصة كاملة قبل ما تدفع دينار
          </h2>
          <p className="mt-4 text-[14.5px] leading-relaxed text-muted-foreground">
            ما نطلبوش منك تثق فينا على العمى. افتح حساب، دير متجرك، وجرّب الطلبات والمخزون والتوصيل والمالية —
            وبعدها قرّر.
          </p>
        </div>

        <div className="mt-9 grid gap-3 sm:grid-cols-3">
          {promises.map((item) => (
            <div key={item.title} className="rounded-lg border border-border bg-card p-5">
              <item.icon className="h-5 w-5 text-primary" strokeWidth={1.75} />
              <h3 className="mt-3 font-display text-[15px] font-semibold text-foreground">{item.title}</h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted-foreground">
          {["بلا عقود طويلة", "الأسعار بالدينار", "إلغاء التجديد في أي وقت"].map((item) => (
            <span key={item} className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-primary" strokeWidth={3} />
              {item}
            </span>
          ))}
          <Link
            to="/register"
            className="group ms-auto inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-primary"
          >
            ابدأ الآن مجاناً
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}