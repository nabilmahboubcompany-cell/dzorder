import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getProductEditorData } from "@/lib/product-fns";
import ProductForm from "@/components/products/form/ProductForm";
import { PageHeader } from "@/components/dashboard/ui";

export const Route = createFileRoute("/_authed/_app/products/$productId")({
  component: EditProductPage,
});

function EditProductPage() {
  const { productId } = Route.useParams();
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const fetchData = useServerFn(getProductEditorData);

  const { data, isLoading } = useQuery({
    queryKey: ["product-editor", store?.id, productId],
    enabled: !!store?.id,
    queryFn: () => fetchData({ data: { product_id: productId } }),
  });

  if (isLoading || !store) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!data?.product) {
    return <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">المنتج غير موجود أو لا تملك صلاحية تعديله.</div>;
  }

  return (
    <div>
      <PageHeader title="تعديل المنتج" description={data.product.name} />
      <ProductForm
        store={store}
        categories={data.categories || []}
        brands={data.brands || []}
        products={data.all_products || []}
        product={data.product}
        variants={data.variants || []}
        crossSellIds={data.cross_sell_ids || []}
        canReadFinance={!!data.can_read_finance}
        canWriteFinance={!!data.can_write_finance}
      />
    </div>
  );
}