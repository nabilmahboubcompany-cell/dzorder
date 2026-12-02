import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, Package, Plus, Search, Star, Tags, Trash2, X } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { formatMoney } from "@/lib/constants";
import { getSellerProductCatalog, manageSellerProduct } from "@/lib/seller-fns";
import { bulkUpdateProducts, duplicateProduct, exportProductsCsv } from "@/lib/product-fns";
import { PageHeader, EmptyState } from "@/components/dashboard/ui";
import KpiRow from "@/components/dashboard/KpiRow";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Image } from "@/components/ui/image";
import SavedViewsBar from "@/components/lists/SavedViewsBar";
import ExportCsvButton from "@/components/lists/ExportCsvButton";
import BulkProductsDialog from "@/components/products/BulkProductsDialog";
import ProductsCsvDialog from "@/components/products/ProductsCsvDialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authed/_app/products/")({
  component: ProductsPage,
});

const SORTS = [
  { value: "newest", label: "الأحدث" },
  { value: "name", label: "الاسم" },
  { value: "price_asc", label: "السعر: الأقل" },
  { value: "price_desc", label: "السعر: الأعلى" },
  { value: "stock_asc", label: "المخزون: الأقل" },
];

function ProductsPage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const permissions = workspace?.access?.permissions || [];
  const canWriteProducts = permissions.includes("*") || permissions.includes("products.write");
  const canImport = permissions.includes("*") || permissions.includes("imports.write");
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const manageProduct = useServerFn(manageSellerProduct);
  const duplicate = useServerFn(duplicateProduct);
  const bulkUpdate = useServerFn(bulkUpdateProducts);
  const fetchCatalog = useServerFn(getSellerProductCatalog);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("newest");
  const [selected, setSelected] = useState([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  const { data: catalog, isLoading } = useQuery({
    queryKey: ["product-catalog", store?.id],
    queryFn: () => fetchCatalog({ data: {} }),
    enabled: !!store?.id,
  });
  const products = catalog?.products ?? [];
  const categories = catalog?.categories ?? [];

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const rows = products.filter((product) => {
      if (category !== "all" && product.category_id !== category) return false;
      if (!term) return true;
      return `${product.name} ${product.sku || ""} ${product.barcode || ""}`.toLowerCase().includes(term);
    });
    const sorted = [...rows];
    if (sort === "name") sorted.sort((a, b) => String(a.name).localeCompare(String(b.name), "ar"));
    else if (sort === "price_asc") sorted.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    else if (sort === "price_desc") sorted.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    else if (sort === "stock_asc") sorted.sort((a, b) => (Number(a.stock_quantity) || 0) - (Number(b.stock_quantity) || 0));
    return sorted;
  }, [products, search, category, sort]);

  const stats = useMemo(() => {
    const active = products.filter((product) => product.is_active !== false).length;
    const drafts = products.filter((product) => product.publish_status === "draft").length;
    const lowStock = products.filter((product) => {
      if (product.track_inventory === false) return false;
      const threshold = Number(product.low_stock_threshold) || Number(store?.low_stock_threshold) || 5;
      return Number(product.stock_quantity) <= threshold;
    }).length;
    return { total: products.length, active, drafts, lowStock };
  }, [products, store?.low_stock_threshold]);

  const selectedIds = selected.filter((id) => visible.some((product) => product.id === id));
  const allSelected = visible.length > 0 && selectedIds.length === visible.length;

  const toggleSelect = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  const toggleActive = async (product, value) => {
    try {
      await manageProduct({ data: { action: "set_active", product_id: product.id, is_active: value } });
      queryClient.invalidateQueries({ queryKey: ["product-catalog"] });
    } catch (error) {
      toast.error(error?.message || "تعذر تحديث حالة المنتج");
    }
  };

  const copy = async (product) => {
    try {
      const created = await duplicate({ data: { product_id: product.id } });
      await queryClient.invalidateQueries();
      toast.success("تم نسخ المنتج كمسودة");
      navigate({ to: "/products/$productId", params: { productId: created.id } });
    } catch (error) {
      toast.error(error?.message || "تعذر نسخ المنتج");
    }
  };

  const remove = async (product) => {
    try {
      await manageProduct({ data: { action: "delete", product_id: product.id } });
      await queryClient.invalidateQueries();
      toast.success("تم حذف المنتج");
    } catch {
      toast.error("تعذر حذف المنتج");
    }
  };

  const applyBulk = async (payload) => {
    setBulkBusy(true);
    try {
      const result = await bulkUpdate({ data: { ids: selectedIds, ...payload } });
      await queryClient.invalidateQueries();
      toast.success(`تم تحديث ${result.updated} منتج`);
      setBulkOpen(false);
      setSelected([]);
    } catch (error) {
      toast.error(error?.message || "تعذر تنفيذ الإجراء");
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="المنتجات"
        description={`${products.length} منتج`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {canWriteProducts ? (
              <Link to="/products/categories">
                <Button variant="outline" className="h-9 gap-2 rounded-md border-border text-[12.5px] font-medium hover:bg-paper-2">
                  <Tags className="h-4 w-4" /> الفئات
                </Button>
              </Link>
            ) : null}
            <ProductsCsvDialog canImport={canImport} />
            <ExportCsvButton fn={exportProductsCsv} />
            {canWriteProducts ? (
              <Link to="/products/new">
                <Button className="h-9 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600">
                  <Plus className="h-4 w-4" /> منتج جديد
                </Button>
              </Link>
            ) : null}
          </div>
        }
      />

      <KpiRow
        className="mb-3"
        items={[
          { label: "إجمالي المنتجات", value: stats.total, hint: "في كتالوج متجرك" },
          { label: "منشور", value: stats.active, hint: "ظاهر للزبائن" },
          { label: "مسودات", value: stats.drafts, hint: "غير منشورة" },
          { label: "مخزون منخفض", value: stats.lowStock, hint: "يحتاج تعبئة" },
        ]}
      />

      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
        <div className="relative min-w-[200px] max-w-sm flex-1">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="بحث بالاسم أو SKU أو الباركود" className="h-9 pr-9 text-[12.5px]" />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="h-9 w-[160px] text-[12px]"><SelectValue placeholder="كل الفئات" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الفئات</SelectItem>
            {categories.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="h-9 w-[150px] text-[12px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            {SORTS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <SavedViewsBar
          page="products"
          params={{ search, category, sort }}
          onApply={(params) => {
            setSearch(params.search || "");
            setCategory(params.category || "all");
            setSort(params.sort || "newest");
          }}
        />
      </div>

      {selectedIds.length > 0 ? (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-accent px-3 py-2">
          <span className="num text-[12px] font-semibold text-accent-foreground">{selectedIds.length} محدد</span>
          <Button size="sm" className="h-8 text-[11.5px]" onClick={() => setBulkOpen(true)}>إجراء جماعي</Button>
          <Button size="sm" variant="ghost" className="h-8 gap-1 text-[11.5px]" onClick={() => setSelected([])}>
            <X className="h-3 w-3" /> إلغاء التحديد
          </Button>
          <label className="ms-auto flex items-center gap-1.5 text-[11.5px] text-accent-foreground">
            <input type="checkbox" checked={allSelected} onChange={() => setSelected(allSelected ? [] : visible.map((product) => product.id))} />
            تحديد الكل
          </label>
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-[136px] rounded-lg border border-border shimmer" />)}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Package}
          title="لا توجد منتجات"
          description="أضف أول منتج ليظهر في متجرك الإلكتروني."
          action={<Link to="/products/new"><Button className="h-10 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground">إضافة منتج</Button></Link>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((product) => {
            const untracked = product.track_inventory === false;
            const threshold = Number(product.low_stock_threshold) || Number(store?.low_stock_threshold) || 5;
            const low = !untracked && Number(product.stock_quantity) <= threshold;
            const checked = selectedIds.includes(product.id);
            return (
              <Card
                key={product.id}
                className={cn(
                  "overflow-hidden transition-shadow duration-240 hover:shadow-lift",
                  checked ? "ring-1 ring-primary" : "",
                )}
              >
                <div className="flex gap-3 p-3">
                  <div className="flex flex-col items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(product.id)}
                      aria-label={`تحديد ${product.name}`}
                      className="h-4 w-4 accent-[hsl(var(--primary))]"
                    />
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-paper-2">
                      {product.images?.[0] ? (
                        <Image src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="grid h-full place-items-center text-line-strong"><Package className="h-6 w-6" strokeWidth={1.5} /></div>
                      )}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      {canWriteProducts ? (
                        <Link to="/products/$productId" params={{ productId: product.id }} className="truncate text-[13.5px] font-semibold text-foreground hover:text-primary">
                          {product.name}
                        </Link>
                      ) : <span className="truncate text-[13.5px] font-semibold text-foreground">{product.name}</span>}
                      {canWriteProducts ? <Switch checked={!!product.is_active} onCheckedChange={(value) => toggleActive(product, value)} /> : null}
                    </div>
                    <p className="num mt-1.5 font-display text-[15px] font-bold leading-none text-foreground">{formatMoney(product.price)}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                      <span className={`num rounded-full px-2 py-0.5 font-semibold ${untracked ? "chip-info" : Number(product.stock_quantity) <= 0 ? "chip-danger" : low ? "chip-warning" : "chip-neutral"}`}>
                        {untracked ? "بدون تتبع مخزون" : `المخزون: ${product.stock_quantity}`}
                      </span>
                      {product.category_name ? <span className="truncate text-muted-foreground">{product.category_name}</span> : null}
                      {product.has_variants ? <span className="text-muted-foreground">خيارات متعددة</span> : null}
                      {product.publish_status === "draft" ? (
                        <span className="rounded-full bg-paper-2 px-2 py-0.5 font-medium text-muted-foreground">مسودة</span>
                      ) : null}
                      {product.is_featured ? (
                        <span className="inline-flex items-center gap-0.5 text-amber-600">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" /> مميز
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
                {canWriteProducts ? (
                  <div className="flex items-center justify-between border-t border-border px-3 py-2">
                    <div className="flex items-center gap-3">
                      <Link to="/products/$productId" params={{ productId: product.id }} className="text-[12px] font-semibold text-primary hover:underline">تعديل</Link>
                      <button
                        type="button"
                        onClick={() => copy(product)}
                        className="flex items-center gap-1 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <Copy className="h-3 w-3" /> نسخ
                      </button>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button type="button" aria-label={`حذف ${product.name}`} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-[#FBE4DF] hover:text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>حذف المنتج؟</AlertDialogTitle>
                          <AlertDialogDescription>سيُحذف «{product.name}» من متجرك. الطلبات السابقة تبقى محفوظة.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>إلغاء</AlertDialogCancel>
                          <AlertDialogAction onClick={() => remove(product)} className="bg-red-600 hover:bg-red-700">حذف</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      <BulkProductsDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        count={selectedIds.length}
        categories={categories}
        onSubmit={applyBulk}
        busy={bulkBusy}
      />
    </div>
  );
}