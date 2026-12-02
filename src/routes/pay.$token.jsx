import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock3, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { verifyOrderPayment } from "@/lib/payments-fns";
import { formatMoney } from "@/lib/constants";

export const Route = createFileRoute("/pay/$token")({
  ssr: false,
  head: () => ({ meta: [{ title: "تأكيد الدفع — DzOrder" }] }),
  component: PayReturnPage,
});

function PayReturnPage() {
  const { token } = Route.useParams();
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["verify-payment", token],
    queryFn: () => verifyOrderPayment({ data: { token } }),
    refetchInterval: (query) => (query.state.data?.paid ? false : 4000),
  });

  return (
    <div className="grid min-h-screen place-items-center bg-navy-950 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-2xl">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <ShieldCheck className="h-7 w-7" />
        </span>

        {isLoading ? (
          <>
            <h1 className="mt-4 font-display text-xl font-bold text-navy-900">جارٍ التحقق من الدفع…</h1>
            <Loader2 className="mx-auto mt-4 h-5 w-5 animate-spin text-brand-600" />
          </>
        ) : !data ? (
          <>
            <h1 className="mt-4 font-display text-xl font-bold text-navy-900">لم نجد هذا الطلب</h1>
            <p className="mt-2 text-sm text-navy-500">تحقق من رابط الدفع أو تواصل مع البائع.</p>
            <Link to="/" className="mt-6 inline-flex rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white">
              العودة للرئيسية
            </Link>
          </>
        ) : data.paid ? (
          <>
            <span className="mx-auto mt-4 grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h1 className="mt-3 font-display text-xl font-bold text-navy-900">تم استلام دفعتك بنجاح</h1>
            <p className="mt-2 text-sm text-navy-500">
              الطلب <span className="num font-semibold text-navy-800">{data.order_number}</span> — المبلغ{" "}
              <span className="num font-semibold text-navy-800">{formatMoney(data.total)}</span>
            </p>
            <Link
              to="/order-confirmation/$token"
              params={{ token }}
              className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700"
            >
              عرض الطلب
            </Link>
          </>
        ) : (
          <>
            <span className="mx-auto mt-4 grid h-12 w-12 place-items-center rounded-full bg-amber-50 text-amber-600">
              <Clock3 className="h-6 w-6" />
            </span>
            <h1 className="mt-3 font-display text-xl font-bold text-navy-900">لم يتم تأكيد الدفع بعد</h1>
            <p className="mt-2 text-sm text-navy-500">
              الطلب <span className="num font-semibold text-navy-800">{data.order_number}</span>. إذا أتممت الدفع للتو فانتظر
              قليلاً ثم أعد التحقق.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-navy-200 px-6 py-3 text-sm font-semibold text-navy-700 hover:border-brand-400"
            >
              {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
              إعادة التحقق
            </button>
            <Link
              to="/order-confirmation/$token"
              params={{ token }}
              className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-navy-50 px-6 py-3 text-sm font-semibold text-navy-700 hover:bg-navy-100"
            >
              عرض تفاصيل الطلب
            </Link>
          </>
        )}
      </div>
    </div>
  );
}