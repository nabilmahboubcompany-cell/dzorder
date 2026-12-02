import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowRight, Check, Loader2, Plus, Tags, Trash2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useWorkspace } from "@/hooks/useWorkspace";
import { manageProductCategory } from "@/lib/seller-fns";
import { PageHeader, EmptyState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authed/_app/products/categories")({
  component: CategoriesPage,
});

function CategoriesPage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const queryClient = useQueryClient();
  const manageCategory = useServerFn(manageProductCategory);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["categories", store?.id],
    enabled: !!store?.id,
    queryFn: async () =>
      (await base44.entities.ProductCategory.filter({ store_id: store.id }, { sort: "sort_order", limit: 100 }))
        .items ?? [],
  });

  const { data: counts = {} } = useQuery({
    queryKey: ["category-counts", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const result = await base44.entities.Product.aggregate({
        query: { store_id: store.id },
        groupBy: "category_id",
      });
      return Object.fromEntries((result?.rows ?? []).map((row) => [row.category_id, row.count]));
    },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["categories"] });

  const addCategory = async () => {
    const name = newName.trim();
    if (!name) return;
    setSaving(true);
    try {
      await manageCategory({ data: { action: "create", name, sort_order: categories.length } });
      setNewName("");
      refresh();
      toast.success("تمت إضافة الفئة");
    } catch (error) {
      toast.error("تعذر إضافة الفئة");
    } finally {
      setSaving(false);
    }
  };

  const rename = async (category) => {
    const name = editingName.trim();
    if (!name || name === category.name) {
      setEditingId(null);
      return;
    }
    try {
      await manageCategory({ data: { action: "rename", category_id: category.id, name } });
      setEditingId(null);
      refresh();
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("تم تعديل الفئة");
    } catch (error) {
      toast.error("تعذر تعديل الفئة");
    }
  };

  const move = async (category, direction) => {
    const index = categories.findIndex((item) => item.id === category.id);
    const target = categories[index + direction];
    if (!target) return;
    try {
      await manageCategory({ data: { action: "reorder", category_id: category.id, target_id: target.id } });
      refresh();
    } catch (error) {
      toast.error("تعذر ترتيب الفئات");
    }
  };

  const remove = async (category) => {
    try {
      await manageCategory({ data: { action: "delete", category_id: category.id } });
      refresh();
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("تم حذف الفئة");
    } catch (error) {
      toast.error("تعذر حذف الفئة");
    }
  };

  return (
    <div>
      <PageHeader
        title="فئات المنتجات"
        description={`${categories.length} فئة — تُستعمل لترتيب منتجاتك في المتجر`}
        action={
          <Link to="/products">
            <Button variant="outline" className="gap-2 border-navy-200">
              <ArrowRight className="h-4 w-4" /> المنتجات
            </Button>
          </Link>
        }
      />

      <Card className="mb-4 flex flex-wrap items-center gap-2 border-navy-100 p-3">
        <Input
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") addCategory();
          }}
          placeholder="اسم فئة جديدة، مثال: عطور"
          className="max-w-xs"
        />
        <Button
          onClick={addCategory}
          disabled={saving || !newName.trim()}
          className="gap-2 bg-brand-600 hover:bg-brand-700"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} إضافة
        </Button>
      </Card>

      {isLoading ? (
        <p className="py-10 text-center text-sm text-navy-500">جارٍ التحميل…</p>
      ) : categories.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="لا توجد فئات"
          description="أضف فئات لتنظيم منتجاتك وتسهيل البحث على زبائنك."
        />
      ) : (
        <Card className="divide-y divide-navy-100 border-navy-100">
          {categories.map((category, index) => (
            <div key={category.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() => move(category, -1)}
                  disabled={index === 0}
                  className="text-navy-300 transition-colors hover:text-brand-600 disabled:opacity-30"
                  aria-label="أعلى"
                >
                  ▲
                </button>
                <button
                  type="button"
                  onClick={() => move(category, 1)}
                  disabled={index === categories.length - 1}
                  className="text-navy-300 transition-colors hover:text-brand-600 disabled:opacity-30"
                  aria-label="أسفل"
                >
                  ▼
                </button>
              </div>

              {editingId === category.id ? (
                <div className="flex flex-1 items-center gap-2">
                  <Input
                    value={editingName}
                    onChange={(event) => setEditingName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") rename(category);
                      if (event.key === "Escape") setEditingId(null);
                    }}
                    autoFocus
                    className="h-8 max-w-xs"
                  />
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-brand-600" onClick={() => rename(category)}>
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-navy-400" onClick={() => setEditingId(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(category.id);
                    setEditingName(category.name);
                  }}
                  className="flex-1 text-right text-sm font-semibold text-navy-900 hover:text-brand-700"
                >
                  {category.name}
                </button>
              )}

              <span className="num rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-semibold text-navy-600">
                {counts[category.id] ?? 0} منتج
              </span>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-red-500 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>حذف الفئة؟</AlertDialogTitle>
                    <AlertDialogDescription>
                      ستُحذف فئة «{category.name}». المنتجات المرتبطة بها تبقى في متجرك بدون فئة.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                    <AlertDialogAction onClick={() => remove(category)} className="bg-red-600 hover:bg-red-700">
                      حذف
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}