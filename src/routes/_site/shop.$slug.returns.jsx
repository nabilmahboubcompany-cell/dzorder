import { createFileRoute } from "@tanstack/react-router";
import { getStorePolicies } from "@/lib/public-fns";
import StorePolicyPage from "@/components/shop/StorePolicyPage";

export const Route = createFileRoute("/_site/shop/$slug/returns")({
  loader: ({ params }) => getStorePolicies({ data: { slug: params.slug } }),
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData ? `الاسترجاع والتبديل — ${loaderData.store.name}` : "المتجر غير متوفر",
      },
      {
        name: "description",
        content: loaderData?.returns_policy?.slice(0, 160) || "سياسة الاسترجاع والتبديل الخاصة بالمتجر.",
      },
    ],
  }),
  component: ReturnsPolicyPage,
});

function ReturnsPolicyPage() {
  const data = Route.useLoaderData();
  return <StorePolicyPage data={data} kind="returns" />;
}