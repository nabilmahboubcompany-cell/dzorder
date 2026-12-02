import { createFileRoute, Link } from "@tanstack/react-router";
import { getReviewRequest } from "@/lib/reviews-fns";
import ReviewRequestForm from "@/components/reviews/ReviewRequestForm";

export const Route = createFileRoute("/_site/review/$token")({
  loader: ({ params }) => getReviewRequest({ data: { token: params.token } }),
  head: () => ({
    meta: [{ title: "قيّم تجربتك" }, { name: "robots", content: "noindex" }],
  }),
  component: ReviewPage,
});

function ReviewPage() {
  const { token } = Route.useParams();
  const data = Route.useLoaderData();

  if (!data) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-foreground">رابط التقييم غير متاح</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">تأكد من الرابط الذي وصلك، أو تواصل مع المتجر.</p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
        >
          العودة للرئيسية
        </Link>
      </div>
    );
  }

  return (
    <div className="container-page max-w-xl py-10 sm:py-14">
      <div className="mb-6 text-center">
        {data.store.logo_url ? (
          <img src={data.store.logo_url} alt={data.store.name} className="mx-auto mb-3 h-12 w-auto object-contain" />
        ) : null}
        <h1 className="font-display text-xl font-bold text-foreground">كيف كانت تجربتك؟</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
          طلبك {data.order.order_number} من {data.store.name} وصل إليك. قيّم المنتجات لمساعدة زبائن آخرين.
        </p>
      </div>
      <ReviewRequestForm data={data} token={token} />
    </div>
  );
}