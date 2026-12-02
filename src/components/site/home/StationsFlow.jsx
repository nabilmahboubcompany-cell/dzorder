import { ArrowLeft, Check, Package, PhoneCall, ShoppingBag, Truck, Wallet } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const STATIONS = [
  {
    n: "01",
    icon: ShoppingBag,
    title: "المتجر وصفحة الطلب",
    text: "متجرك باسمك، وصفحة هبوط لكل منتج بفورم طلب مبني للدفع عند الاستلام: الزبون يختار الولاية فيظهر سعر التوصيل وحده.",
    points: ["قوالب جاهزة بهويتك", "حقول طلب تختارها", "كوبونات وعروض"],
    visual: "store",
  },
  {
    n: "02",
    icon: PhoneCall,
    title: "تأكيد الطلبات",
    text: "قائمة تأكيد مرتّبة، فريقك يعيّط ويأكّد، وسجل الزبون أمام كل عضو: كم طرد استلم وكم رجع.",
    points: ["توزيع على الفريق", "سجل مكالمات", "تقليل الرفض"],
    visual: "confirm",
  },
  {
    n: "03",
    icon: Package,
    title: "المخزون والباركود",
    text: "المخزون ينقص مع كل طرد ويرجع مع كل رتور، مع تنبيه قبل ما يخلص المنتج وجرد ونقطة بيع.",
    points: ["حركات مسجّلة", "باركود ونقطة بيع", "تنبيه نقص"],
    visual: "stock",
  },
  {
    n: "04",
    icon: Truck,
    title: "الشحن والتتبّع",
    text: "كل شركات التوصيل في مكان واحد، سعر لكل ولاية، ورقم تتبع يرجع لكل طلبية مع بوليصة جاهزة للطباعة.",
    points: ["Yalidine · ZR · NOEST", "تتبّع تلقائي", "وصولات بعلامتك"],
    visual: "ship",
  },
  {
    n: "05",
    icon: Wallet,
    title: "المالية والربح الحقيقي",
    text: "المحصّل، المستحق عند كل شركة، تسويات السواق، والمصاريف — والربح الصافي بعد كل التكاليف، بلا حسابات في الورق.",
    points: ["محافظ وتسويات", "ربح لكل منتج", "تقارير جاهزة"],
    visual: "money",
  },
];

function Visual({ kind }) {
  if (kind === "store") {
    return (
      <div className="rounded-lg border border-border bg-card p-3">
        <div className="flex items-center gap-2">
          <span className="h-10 w-10 shrink-0 rounded-md bg-paper-3" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11.5px] font-semibold text-foreground">فستان صيفي أبيض</p>
            <p className="num text-[11px] text-muted-foreground">4,900 دج</p>
          </div>
        </div>
        <div className="mt-2.5 space-y-1.5">
          <div className="flex items-center justify-between rounded-md border border-border px-2 py-1.5 text-[10.5px] text-muted-foreground">
            الولاية <span className="text-foreground">وهران · 31</span>
          </div>
          <div className="flex items-center justify-between rounded-md border border-border px-2 py-1.5 text-[10.5px] text-muted-foreground">
            التوصيل <span className="num text-foreground">600 دج</span>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between rounded-md bg-primary px-2 py-1.5 text-[10.5px] font-semibold text-primary-foreground">
          اطلب الآن <span className="num">5,500 دج</span>
        </div>
      </div>
    );
  }

  if (kind === "confirm") {
    return (
      <div className="rounded-lg border border-border bg-card p-3">
        <div className="flex items-center justify-between">
          <p className="num text-[11px] font-semibold text-foreground" dir="ltr">
            #00001285
          </p>
          <span className="rounded-full bg-warning/12 px-2 py-0.5 text-[10px] font-medium text-warning">
            قيد التأكيد
          </span>
        </div>
        <p className="mt-1.5 text-[11.5px] text-foreground">نور هـ. · البليدة</p>
        <p className="num text-[10.5px] text-muted-foreground" dir="ltr">
          0550 00 12 85
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          <span className="rounded-md bg-success/10 px-2 py-1.5 text-center text-[10.5px] font-semibold text-success">
            تم التأكيد
          </span>
          <span className="rounded-md border border-border px-2 py-1.5 text-center text-[10.5px] text-muted-foreground">
            لا يرد
          </span>
        </div>
        <p className="mt-2 text-[9.5px] text-muted-foreground">سجل الزبون: استلم 5 من 6 طلبات</p>
      </div>
    );
  }

  if (kind === "stock") {
    return (
      <div className="rounded-lg border border-border bg-card p-3">
        {[
          { name: "فستان صيفي أبيض", qty: 47, delta: "-1" },
          { name: "قميص كتان", qty: 8, delta: "+1" },
        ].map((row) => (
          <div key={row.name} className="flex items-center justify-between border-b border-border py-2 last:border-0">
            <div>
              <p className="text-[11px] font-medium text-foreground">{row.name}</p>
              <p className="num text-[9.5px] text-muted-foreground">{row.qty} في المخزون</p>
            </div>
            <span
              className={cn(
                "num rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                row.delta === "-1" ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success",
              )}
            >
              {row.delta}
            </span>
          </div>
        ))}
        <p className="mt-2 rounded-md bg-paper-2 px-2 py-1.5 text-[9.5px] text-muted-foreground">
          تنبيه: «قميص كتان» قارب على النفاد
        </p>
      </div>
    );
  }

  if (kind === "ship") {
    return (
      <div className="rounded-lg border border-border bg-card p-3">
        {[
          { c: "Yalidine", t: "yal-4K2D9R", s: "تم الشحن" },
          { c: "ZR Express", t: "zr-7M3P1C", s: "قيد النقل" },
        ].map((row) => (
          <div key={row.t} className="flex items-center justify-between border-b border-border py-2 last:border-0">
            <div>
              <p className="text-[11px] font-medium text-foreground">{row.c}</p>
              <p className="num text-[9.5px] text-muted-foreground" dir="ltr">
                {row.t}
              </p>
            </div>
            <span className="rounded-full bg-accent px-2 py-0.5 text-[9.5px] text-accent-foreground">{row.s}</span>
          </div>
        ))}
        <div className="mt-2 flex items-center gap-1.5 rounded-md bg-paper-2 px-2 py-1.5 text-[9.5px] text-muted-foreground">
          <Check className="h-3 w-3 text-success" strokeWidth={3} /> بوليصة جاهزة للطباعة
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex items-baseline justify-between">
        <p className="text-[10.5px] text-muted-foreground">الربح الصافي</p>
        <p className="num text-[15px] font-bold text-foreground">595,000 دج</p>
      </div>
      <div className="mt-2.5 space-y-2">
        {[
          { l: "السلعة", v: "612,000", w: "62%" },
          { l: "التوصيل", v: "204,000", w: "38%" },
          { l: "الرتور", v: "45,000", w: "16%" },
          { l: "الإعلانات", v: "255,000", w: "44%" },
        ].map((row) => (
          <div key={row.l}>
            <div className="flex justify-between text-[9.5px] text-muted-foreground">
              <span>{row.l}</span>
              <span className="num">{row.v}</span>
            </div>
            <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-paper-3">
              <div className="h-full rounded-full bg-foreground/30" style={{ width: row.w }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StationsFlow() {
  return (
    <section id="how" className="scroll-mt-20 border-t border-border bg-background py-20 lg:py-28">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">كيف يخدم</p>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.4rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            خمس محطات، من الإعلان حتى الكاش
          </h2>
          <p className="mt-4 text-[14.5px] leading-relaxed text-muted-foreground">
            كل طلبية تمرّ بنفس المسار، وكل محطة فيها شاشة تشتغل عليها — بلا إكسل ولا تنقّل بين المواقع.
          </p>
        </div>

        <div className="mt-12 space-y-3">
          {STATIONS.map((station, index) => (
            <div
              key={station.n}
              className={cn(
                "grid items-center gap-5 rounded-xl border border-border bg-card p-5 lg:grid-cols-[1fr_320px] lg:gap-10 lg:p-6",
                index % 2 === 1 && "lg:grid-cols-[320px_1fr]",
              )}
            >
              <div className={cn(index % 2 === 1 && "lg:order-2")}>
                <div className="flex items-center gap-3">
                  <span className="num font-display text-[13px] font-bold text-muted-foreground">{station.n}</span>
                  <span className="grid h-8 w-8 place-items-center rounded-md bg-accent text-accent-foreground">
                    <station.icon className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                </div>
                <h3 className="mt-3 font-display text-[19px] font-semibold leading-snug text-foreground">
                  {station.title}
                </h3>
                <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-muted-foreground">{station.text}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {station.points.map((point) => (
                    <li
                      key={point}
                      className="rounded-full border border-border bg-paper px-2.5 py-1 text-[10.5px] text-muted-foreground"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={cn(index % 2 === 1 && "lg:order-1")}>
                <Visual kind={station.visual} />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            to="/register"
            className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-6 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-brand-600"
          >
            ابدأ بالطلب الأول
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link
            to="/features"
            className="inline-flex h-11 items-center rounded-[10px] border border-line-strong px-6 text-[13px] font-semibold text-foreground transition-colors hover:bg-paper-2"
          >
            كل المميزات
          </Link>
        </div>
      </div>
    </section>
  );
}