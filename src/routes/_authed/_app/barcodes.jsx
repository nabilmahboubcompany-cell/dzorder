import { useCallback, useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ScanBarcode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/ui";
import { useWorkspace } from "@/hooks/useWorkspace";
import { deleteBarcodeAlias, listBarcodeAliases, saveBarcodeAlias, searchBarcodeProducts } from "@/lib/barcode-fns";
import BarcodeAliasForm from "@/components/barcodes/BarcodeAliasForm";
import BarcodeAliasList from "@/components/barcodes/BarcodeAliasList";

export const Route = createFileRoute("/_authed/_app/barcodes")({
  head: () => ({ meta: [{ title: "أكواد الباركود — DzOrder" }] }),
  component: BarcodesPage,
});

function BarcodesPage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const permissions = workspace?.access?.permissions || [];
  const canWrite = permissions.includes("*") || permissions.includes("products.write");

  const queryClient = useQueryClient();
  const list = useServerFn(listBarcodeAliases);
  const searchProducts = useServerFn(searchBarcodeProducts);
  const save = useServerFn(saveBarcodeAlias);
  const remove = useServerFn(deleteBarcodeAlias);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [productQuery, setProductQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data: aliases = [], isLoading } = useQuery({
    queryKey: ["barcode-aliases", store?.id, search],
    enabled: !!store?.id,
    queryFn: () => list({ data: { search } }),
  });

  const { data: products = [], isFetching: searching } = useQuery({
    queryKey: ["barcode-products", store?.id, productQuery],
    enabled: !!store?.id,
    queryFn: () => searchProducts({ data: { query: productQuery } }),
  });

  const handleProductSearch = useCallback((value) => setProductQuery(value), []);

  const handleCreate = async (payload) => {
    setSaving(true);
    try {
      await save({ data: payload });
      await queryClient.invalidateQueries({ queryKey: ["barcode-aliases"] });
      toast.success("تم ربط الكود بالمنتج");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (alias) => {
    setDeletingId(alias.id);
    try {
      await remove({ data: { id: alias.id } });
      await queryClient.invalidateQueries({ queryKey: ["barcode-aliases"] });
      toast.success("تم حذف الكود");
    } catch (error) {
      toast.error("تعذر حذف الكود");
    } finally {
      setDeletingId("");
    }
  };

  return (
    <div>
      <PageHeader
        title="أكواد الباركود"
        description="اربط أي باركود بمنتج أو خيار، فيتعرف عليه الماسح ونقطة البيع مباشرة."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/scanner">
              <ScanBarcode className="h-4 w-4" />
              تجربة الماسح
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {canWrite ? (
          <BarcodeAliasForm
            products={products}
            searching={searching}
            onSearch={handleProductSearch}
            onSubmit={handleCreate}
            saving={saving}
          />
        ) : (
          <p className="rounded-lg border border-border bg-card p-4 text-[12.5px] text-muted-foreground">
            عرض الأكواد متاح لك، أما الربط والحذف فيتطلبان صلاحية إدارة المنتجات.
          </p>
        )}
        <BarcodeAliasList
          aliases={aliases}
          loading={isLoading}
          search={searchInput}
          onSearch={setSearchInput}
          onDelete={handleDelete}
          deletingId={deletingId}
        />
      </div>
    </div>
  );
}