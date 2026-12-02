import { createFileRoute } from "@tanstack/react-router";
import { getStorePolicies } from "@/lib/public-fns";
import StorePolicyPage from "@/components/shop/StorePolicyPage";

export const Route = createFileRoute("/_site/shop/$slug/shipping")({
  loader: ({ params }) => getStorePolicies({ data: { slug: params.slug } }),
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData ? `الشحن والتوصيل — ${loaderData.store.name}` : "المتجر غير متوفر",
      },
      {
        name: "description",
        content: loaderData?.shipping_policy?.slice(0, 160) || "تفاصيل الشحن والتوصيل الخاصة بالمتجر.",
      },
    ],
  }),
  component: ShippingPolicyPage,
});

function ShippingPolicyPage() {
  const data = Route.useLoaderData();
  return <StorePolicyPage data={data} kind="shipping" />;
}