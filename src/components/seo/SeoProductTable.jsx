import { Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { formatMoney } from "@/lib/constants";

const tone = (score) => (score >= 75 ? "text-emerald-700" : score >= 50 ? "text-amber-700" : "text-red-600");

// المنتجات الأضعف في البيانات: الصورة والوصف والتصنيف هي ما يقرأه محرك البحث.
export default function SeoProductTable({ products = [], storeSlug = "" }) {
  if (!products.length) {
    return (
      <div className="rounded-xl border border-dashed border-navy-200 px-4 py-10 text-center">
        <p className="text-[12.5px] font-semibold text-navy-700">كل منتجاتك مكتملة البيانات</p>
        <p className="mt-1 text-[11px] text-navy-500">لا يوجد منتج ناقص الصورة أو الوصف حالياً.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-navy-100 bg-white">
      <div className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-navy-100 px-4 py-2.5">
        <p className="text-[12.5px] font-semibold text-navy-800">منتجات تحتاج تحسيناً</p>
        <Link to="/products" className="text-[11px] font-semibold text-brand-700 hover:underline">
          كل المنتجات
        </Link>
      </div>
      <ul className="divide-y divide-navy-50">
        {products.map((product) => (
          <li key={product.id} className="flex items-center gap-3 px-4 py-2.5">
            {product.image ? (
              <img src={product.image} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
            ) : (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-navy-50 text-[10px] text-navy-400">
                بلا صورة
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold text-navy-800">{product.name}</p>
              <p className="mt-0.5 truncate text-[10.5px] text-navy-500">{product.issues.join(" · ")}</p>
            </div>
            <span className="num hidden shrink-0 text-[11.5px] text-navy-500 sm:block">{formatMoney(product.price)}</span>
            <span className={`num shrink-0 text-[12px] font-bold ${tone(product.score)}`}>{product.score}</span>
            {storeSlug && product.slug ? (
              <a
                href={`/shop/${storeSlug}/${product.slug}`}
                target="_blank"
                rel="noreferrer"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-navy-400 hover:bg-navy-50 hover:text-navy-700"
                aria-label="معاينة المنتج"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
            <Link
              to="/products/$productId"
              params={{ productId: product.id }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-navy-200 px-2.5 py-1 text-[10.5px] font-semibold text-navy-600 hover:border-brand-300 hover:text-brand-700"
            >
              تحسين <ArrowLeft className="h-3 w-3" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}