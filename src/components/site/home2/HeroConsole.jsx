import { ArrowLeft, BadgeCheck, CircleDollarSign, Package, TrendingUp, Truck } from "lucide-react";

const KPIS = [
  { label: "طلبات اليوم", value: "128", delta: "+18" },
  { label: "نسبة التأكيد", value: "86%" },
  { label: "قيد التوصيل", value: "74" },
  { label: "ربح صافٍ", value: "186,400" },
];

const ORDERS = [
  { no: "1284", name: "أمينة ب.", wilaya: "سطيف", total: "5,400", state: "مؤكدة", tone: "bg-success-50 text-success-700" },
  { no: "1285", name: "نور هـ.", wilaya: "البليدة", total: "3,900", state: "قيد التأكيد", tone: "bg-warning-50 text-warning-700" },
  { no: "1286", name: "كريم ت.", wilaya: "بجاية", total: "7,200", state: "مُسلّمة", tone: "bg-success-50 text-success-700" },
];

const BARS = [38, 62, 48, 78, 56, 92, 70, 84];

/** واجهة المنصة داخل الهيرو: بطاقة لوحة تحكم حقيقية الشكل، بلا صور ثقيلة. */
export default function HeroConsole() {
  return (
    <div className="dz-scene relative mx-auto w-full max-w-[560px]">
      <div aria-hidden="true" className="dz-halo absolute inset-x-2 -top-6 h-[300px] opacity-80" />

      <div className="dz-stage dz-tilt-soft relative">
        <div className="dz-console-scan overflow-hidden rounded-2xl border border-white/15 bg-white text-navy-950 shadow-[0_60px_130px_-50px_rgba(0,0,0,0.95)]">
          <div className="flex items-center gap-2 border-b border-black/5 bg-paper-2 px-3 py-2">
            <span className="flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
              <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
              <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
            </span>
            <span className="mx-auto rounded-md bg-white px-3 py-0.5 text-[9.5px] text-navy-500" dir="ltr">
              app.dzorder.dz
            </span>
            <span className="flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-[9px] font-semibold text-success-700">
              <span className="dz-pulse-dot h-1.5 w-1.5 rounded-full bg-success-500" /> مباشر
            </span>
          </div>

          <div className="bg-gradient-to-b from-white to-paper-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy-400">لوحة البائع</p>
                <p className="mt-0.5 font-display text-[15px] font-bold leading-tight">متجر النور</p>
              </div>
              <span className="flex items-center gap-1 rounded-md border border-black/5 bg-white px-2 py-1 text-[9px] font-semibold text-navy-600">
                <TrendingUp className="h-3 w-3 text-success-600" strokeWidth={2.2} /> هذا الشهر
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {KPIS.map((kpi) => (
                <div key={kpi.label} className="rounded-lg border border-black/5 bg-white px-1.5 py-1.5">
                  <p className="truncate text-[8.5px] text-navy-400">{kpi.label}</p>
                  <p className="num mt-0.5 text-[11.5px] font-bold leading-none">{kpi.value}</p>
                  {kpi.delta ? (
                    <p className="num mt-0.5 text-[8px] font-semibold text-success-600" dir="ltr">
                      {kpi.delta}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-[1.35fr_0.65fr] gap-1.5">
              <div className="rounded-lg border border-black/5 bg-white p-2">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1 text-[9px] font-semibold text-navy-700">
                    <Package className="h-2.5 w-2.5" strokeWidth={2.2} /> آخر الطلبات
                  </p>
                  <span className="num text-[8px] text-navy-400">128</span>
                </div>
                <div className="mt-1.5 space-y-1">
                  {ORDERS.map((order) => (
                    <div key={order.no} className="flex items-center justify-between gap-1 rounded-md bg-paper-2/70 px-1.5 py-1">
                      <div className="min-w-0">
                        <p className="truncate text-[8.5px] font-semibold text-navy-900">
                          {order.name} · {order.wilaya}
                        </p>
                        <p className="num text-[7.5px] text-navy-400" dir="ltr">
                          #{order.no}
                        </p>
                      </div>
                      <div className="text-end">
                        <p className="num text-[8.5px] font-bold text-navy-950">{order.total}</p>
                        <span className={`mt-0.5 inline-block rounded px-1 text-[7px] font-semibold ${order.tone}`}>
                          {order.state}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="rounded-lg border border-black/5 bg-white p-2">
                  <p className="flex items-center gap-1 text-[8.5px] font-semibold text-navy-700">
                    <CircleDollarSign className="h-2.5 w-2.5" strokeWidth={2.2} /> المبيعات
                  </p>
                  <div className="mt-1.5 flex h-[38px] items-end gap-1">
                    {BARS.map((height, index) => (
                      <span
                        key={index}
                        className="flex-1 rounded-sm bg-navy-900/80"
                        style={{ height: `${height}%`, opacity: 0.35 + index * 0.07 }}
                      />
                    ))}
                  </div>
                </div>
                <div className="rounded-lg border border-black/5 bg-white p-2">
                  <p className="flex items-center gap-1 text-[8.5px] font-semibold text-navy-700">
                    <Truck className="h-2.5 w-2.5" strokeWidth={2.2} /> الشحن
                  </p>
                  <div className="mt-1 space-y-1">
                    {[
                      { name: "Yalidine", state: "تم الشحن" },
                      { name: "ZR Express", state: "قيد النقل" },
                    ].map((row) => (
                      <div key={row.name} className="flex items-center justify-between gap-1">
                        <span className="truncate text-[7.5px] text-navy-600">{row.name}</span>
                        <span className="text-[7px] font-semibold text-success-600">{row.state}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* إشعار طلب جديد */}
        <div className="dz-float absolute -start-3 top-16 hidden w-[168px] rounded-xl border border-white/15 bg-navy-900/95 p-2.5 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] backdrop-blur sm:block">
          <p className="flex items-center gap-1.5 text-[9.5px] font-semibold text-success-400">
            <span className="dz-pulse-dot h-1.5 w-1.5 rounded-full bg-success-400" /> طلب جديد وصل
          </p>
          <p className="mt-1.5 text-[11px] font-bold text-white">سارة م. — وهران</p>
          <p className="num mt-0.5 text-[9.5px] text-white/50">4,100 دج · الدفع عند الاستلام</p>
        </div>

        {/* تحصيل مؤكد */}
        <div className="dz-float-slow absolute -end-2 bottom-8 hidden w-[176px] rounded-xl border border-white/15 bg-white p-2.5 shadow-[0_30px_60px_-28px_rgba(0,0,0,0.75)] sm:block">
          <p className="flex items-center gap-1.5 text-[9.5px] font-semibold text-success-700">
            <BadgeCheck className="h-3 w-3" strokeWidth={2.4} /> تسوية السائق
          </p>
          <p className="num mt-1 text-[13px] font-bold text-navy-950">42,300 دج</p>
          <p className="mt-0.5 flex items-center gap-1 text-[8.5px] text-navy-500">
            محصّل اليوم <ArrowLeft className="h-2.5 w-2.5" /> محفظة المتجر
          </p>
        </div>
      </div>
    </div>
  );
}