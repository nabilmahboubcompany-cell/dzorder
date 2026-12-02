import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getProductEditorData } from "@/lib/product-fns";
import ProductForm from "@/components/products/form/ProductForm";
import { PageHeader } from "@/components/dashboard/ui";

export const Route = createFileRoute("/_authed/_app/products/new")({
  component: NewProductPage,
});

function NewProductPage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const fetchData = useServerFn(getProductEditorData);

  const { data, isLoading } = useQuery({
    queryKey: ["product-editor", store?.id, "new"],
    queryFn: () => fetchData({ data: {} }),
    enabled: !!store?.id,
  });

  if (isLoading || !store) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="منتج جديد" description="كل التفاصيل في شاشة واحدة: صور، متغيرات، تسعير، SEO وشحن." />
      <ProductForm
        store={store}
        categories={data?.categories || []}
        brands={data?.brands || []}
        products={data?.all_products || []}
        canReadFinance={!!data?.can_read_finance}
        canWriteFinance={!!data?.can_write_finance}
      />
    </div>
  );
}