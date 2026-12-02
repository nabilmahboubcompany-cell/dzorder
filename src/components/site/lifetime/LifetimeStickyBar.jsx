import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { formatPrice } from "@/lib/plans";

/** شريط سفلي ثابت على الهاتف: السعر + المقاعد + زر الحجز، بلا ما يغطي المحتوى. */
export default function LifetimeStickyBar({ price, left, open }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-navy-950/95 px-4 py-3 backdrop-blur lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="num font-display text-[18px] font-bold leading-none text-white">
            {formatPrice(price)} <span className="text-[11px] font-medium text-white/55">دج / مرة واحدة</span>
          </p>
          <p className="mt-1 truncate text-[10.5px] text-white/45">
            {open ? `${left} مقعداً متبقياً من 200` : "العرض مغلق — الخطط الشهرية متاحة"}
          </p>
        </div>
        {open ? (
          <Link
            to="/checkout/$planSlug"
            params={{ planSlug: "lifetime" }}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] bg-white px-4 text-[12.5px] font-semibold text-navy-950"
          >
            احجز مقعدي
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <Link
            to="/pricing"
            className="inline-flex h-10 shrink-0 items-center rounded-[10px] border border-white/25 px-4 text-[12.5px] font-semibold text-white"
          >
            شوف الخطط
          </Link>
        )}
      </div>
    </div>
  );
}