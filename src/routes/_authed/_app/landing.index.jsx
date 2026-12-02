import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LayoutTemplate, Loader2, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { deleteLanding, listLandingPages, setLandingPublished } from "@/lib/landing-fns";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import KpiRow from "@/components/dashboard/KpiRow";
import LandingPageCard from "@/components/landing/LandingPageCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/landing/")({
  component: LandingListPage,
});

const FILTERS = [
  { value: "all", label: "الكل" },
  { value: "published", label: "منشورة" },
  { value: "draft", label: "مسودة" },
  { value: "none", label: "بدون صفحة" },
];

function LandingListPage() {
  const fetchList = useServerFn(listLandingPages);
  const togglePublishedFn = useServerFn(setLandingPublished);
  const deleteFn = useServerFn(deleteLanding);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const { data, isLoading } = useQuery({ queryKey: ["landing-pages"], queryFn: () => fetchList() });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["landing-pages"] });

  const togglePublished = useMutation({
    mutationFn: (payload) => togglePublishedFn({ data: payload }),
    onSuccess: (result) => {
      toast.success(result?.is_published ? "الصفحة منشورة الآن" : "تم تحويل الصفحة إلى مسودة");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر تغيير حالة النشر"),
  });

  const remove = useMutation({
    mutationFn: (productId) => deleteFn({ data: { product_id: productId } }),
    onSuccess: () => {
      toast.success("تم حذف صفحة الهبوط");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const all = data?.items || [];

  const stats = useMemo(() => {
    const withPage = all.filter((item) => item.landing).length;
    const published = all.filter((item) => item.landing?.is_published).length;
    return { total: all.length, withPage, published, missing: all.length - withPage };
  }, [all]);

  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    return all.filter((item) => {
      if (term && !item.name.toLowerCase().includes(term)) return false;
      if (filter === "published") return item.landing?.is_published === true;
      if (filter === "draft") return item.landing && !item.landing.is_published;
      if (filter === "none") return !item.landing;
      return true;
    });
  }, [all, search, filter]);

  const copyLink = (slug) => {
    navigator.clipboard.writeText(`${window.location.origin}/offer/${slug}`);
    toast.success("تم نسخ رابط صفحة الهبوط");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="صفحات الهبوط"
        description="صفحة عرض مستقلة لكل منتج — رابط خاص تشاركه في إعلاناتك"
        action={
          <Button asChild variant="outline" className="h-9 gap-1.5 text-[12.5px]">
            <Link to="/studio" search={{ surface: "landing" }}>
              <Sparkles className="h-3.5 w-3.5" /> تخصيص التصميم
            </Link>
          </Button>
        }
      />

      <KpiRow
        items={[
          { label: "المنتجات", value: stats.total, hint: "إجمالي منتجات المتجر" },
          { label: "صفحات جاهزة", value: stats.withPage, hint: "لها صفحة هبوط" },
          { label: "منشورة", value: stats.published, hint: "ظاهرة للزوار الآن" },
          { label: "بدون صفحة", value: stats.missing, hint: "تحتاج إنشاء صفحة" },
        ]}
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              className={cn(
                "rounded-full border px-3 py-1 text-[11.5px] font-medium transition-colors",
                filter === option.value
                  ? "border-primary/20 bg-accent text-accent-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute inset-y-0 end-2.5 my-auto h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ابحث عن منتج…"
            className="h-9 pe-8 text-[13px]"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="shimmer h-64 rounded-lg border border-border" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={LayoutTemplate}
          title={all.length === 0 ? "لا توجد منتجات بعد" : "لا نتائج مطابقة"}
          description={
            all.length === 0
              ? "أضف منتجاً أولاً، ثم أنشئ له صفحة هبوط جاهزة للنشر."
              : "غيّر البحث أو الفلتر لعرض صفحات أخرى."
          }
          action={
            all.length === 0 ? (
              <Button asChild className="h-9 text-[12.5px]">
                <Link to="/products/new">أضف منتجاً</Link>
              </Button>
            ) : (
              <Button
                variant="outline"
                className="h-9 text-[12.5px]"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                مسح الفلاتر
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <LandingPageCard
              key={item.id}
              item={item}
              busy={togglePublished.isPending || remove.isPending}
              onToggle={(productId, value) => togglePublished.mutate({ product_id: productId, is_published: value })}
              onCopy={copyLink}
              onDelete={(productId) => remove.mutate(productId)}
            />
          ))}
        </div>
      )}

      {remove.isPending ? (
        <div className="fixed bottom-4 end-4 z-50 flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-[12px] text-muted-foreground shadow-lg">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> جارٍ الحذف…
        </div>
      ) : null}
    </div>
  );
}