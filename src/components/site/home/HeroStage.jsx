import { BadgeCheck, Package, ShieldCheck, ShoppingBag, Sparkles, Store, Truck, Wallet } from "lucide-react";

const products = [
  { name: "عباية كلاسيك", price: "4,800", icon: ShoppingBag, tone: "from-rose-100 to-rose-50" },
  { name: "عطر Noir", price: "3,200", icon: Sparkles, tone: "from-violet-100 to-violet-50" },
  { name: "حقيبة جلد", price: "6,500", icon: Package, tone: "from-amber-100 to-amber-50" },
];

const bars = [42, 66, 38, 84, 58, 96, 74];

export default function HeroStage() {
  return (
    <div className="relative mx-auto w-full max-w-[600px]">
      <div aria-hidden="true" className="dz-halo absolute inset-x-4 top-6 h-[320px] opacity-70" />

      <div className="dz-scene relative">
        <div className="dz-stage dz-tilt relative">
          {/* واجهة المتجر */}
          <div className="overflow-hidden rounded-[18px] border border-white/15 bg-white text-navy-950 shadow-[0_60px_130px_-45px_rgba(0,0,0,0.9)]">
            <div className="flex items-center gap-2 border-b border-black/5 bg-paper-2 px-3 py-2">
              <span className="flex gap-1">
                <span className="h-2 w-2 rounded-full bg-line-strong" />
                <span className="h-2 w-2 rounded-full bg-line-strong" />
                <span className="h-2 w-2 rounded-full bg-line-strong" />
              </span>
              <span className="mx-auto rounded-md bg-white px-3 py-1 text-[10px] text-navy-500" dir="ltr">
                nour.dzorder.app
              </span>
              <span className="rounded bg-navy-950 px-2 py-0.5 text-[9px] font-semibold text-white">متجري</span>
            </div>

            <div className="bg-gradient-to-b from-white to-paper-2 px-4 pb-4 pt-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-navy-400">DzOrder Store</p>
                  <h3 className="mt-1 font-display text-[23px] font-bold leading-tight text-navy-950">متجر النور</h3>
                  <p className="mt-1 text-[11px] text-navy-500">أزياء وإكسسوارات · توصيل 58 ولاية</p>
                  <span className="mt-2.5 inline-flex items-center gap-1 rounded-md bg-navy-950 px-2.5 py-1.5 text-[10px] font-semibold text-white">
                    اطلب الآن — الدفع عند الاستلام
                  </span>
                </div>
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-black/5 bg-white shadow-sm">
                  <Store className="h-7 w-7 text-navy-400" strokeWidth={1.4} />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {products.map((item) => (
                  <div key={item.name} className="rounded-lg border border-black/5 bg-white p-2 shadow-[0_1px_0_rgba(0,0,0,0.02)]">
                    <div className={`grid h-12 place-items-center rounded-md bg-gradient-to-br ${item.tone}`}>
                      <item.icon className="h-5 w-5 text-navy-700/60" strokeWidth={1.4} />
                    </div>
                    <p className="mt-1.5 truncate text-[9.5px] font-semibold text-navy-900">{item.name}</p>
                    <p className="num text-[9.5px] font-bold text-navy-950">{item.price} دج</p>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-black/5 bg-white px-2.5 py-1.5 text-[9px] text-navy-500">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-emerald-600" strokeWidth={2} /> معاينة قبل الدفع
                </span>
                <span className="flex items-center gap-1">
                  <Truck className="h-3 w-3" strokeWidth={2} /> تتبع مباشر للشحنة
                </span>
              </div>
            </div>
          </div>

          {/* إشعار طلب جديد */}
          <div className="dz-lift-2 dz-float absolute -top-5 -start-3 hidden w-[196px] rounded-xl border border-white/15 bg-navy-900/95 p-3 text-white shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] backdrop-blur sm:block">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-white/85">
                <Package className="h-3.5 w-3.5" strokeWidth={1.8} /> طلب جديد
              </span>
              <span className="rounded-full bg-success/20 px-1.5 py-0.5 text-[8.5px] font-semibold text-success">الآن</span>
            </div>
            <p className="num mt-1.5 text-[13px] font-bold">#1052 · 5,400 دج</p>
            <p className="text-[10px] text-white/50">وهران · توصيل للمنزل</p>
          </div>

          {/* المحصّل اليوم */}
          <div className="dz-lift-3 dz-float absolute -bottom-6 -end-3 hidden w-[186px] rounded-xl border border-white/15 bg-navy-900/95 p-3 text-white shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] backdrop-blur [animation-delay:1.6s] sm:block lg:-end-6">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-white/70">
              <Wallet className="h-3.5 w-3.5" strokeWidth={1.8} /> المحصّل اليوم
            </div>
            <p className="num mt-1 text-[17px] font-bold leading-none">84,500 دج</p>
            <div className="mt-2 flex h-7 items-end gap-1">
              {bars.map((height, index) => (
                <span key={index} className="flex-1 rounded-sm bg-success/70" style={{ height: `${height}%` }} />
              ))}
            </div>
          </div>

          {/* تأكيد الطلب */}
          <div className="dz-lift dz-float absolute -bottom-8 start-2 hidden w-[170px] rounded-xl border border-white/15 bg-navy-900/95 p-2.5 text-white shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] backdrop-blur [animation-delay:2.4s] lg:block">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold text-white/85">
              <BadgeCheck className="h-3.5 w-3.5 text-success" strokeWidth={2} /> تم تأكيد 12 طلباً
            </p>
            <p className="mt-1 text-[9.5px] leading-relaxed text-white/45">فريق التأكيد أنهى القائمة قبل 10:00 صباحاً.</p>
          </div>
        </div>
      </div>
    </div>
  );
}