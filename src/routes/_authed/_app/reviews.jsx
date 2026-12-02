import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, MessageSquareQuote } from "lucide-react";
import { toast } from "sonner";
import { deleteReview, listStoreReviews, setReviewStatus } from "@/lib/reviews-fns";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import ReviewRequestsPanel from "@/components/reviews/ReviewRequestsPanel";
import ReviewsModerationList from "@/components/reviews/ReviewsModerationList";
import QuestionsPanel from "@/components/questions/QuestionsPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/reviews")({
  component: ReviewsPage,
});

const FILTERS = [
  { key: "pending", label: "بانتظار المراجعة" },
  { key: "published", label: "منشورة" },
  { key: "rejected", label: "مرفوضة" },
  { key: "all", label: "الكل" },
];

const CHIP = "inline-flex items-center rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors";

function ReviewsPage() {
  const queryClient = useQueryClient();
  const fetchReviews = useServerFn(listStoreReviews);
  const changeStatus = useServerFn(setReviewStatus);
  const remove = useServerFn(deleteReview);
  const [filter, setFilter] = useState("pending");

  const { data: reviews = [], isLoading } = useQuery({ queryKey: ["store-reviews"], queryFn: () => fetchReviews() });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["store-reviews"] });

  const statusMutation = useMutation({
    mutationFn: (payload) => changeStatus({ data: payload }),
    onSuccess: () => {
      toast.success("تم تحديث حالة التقييم");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر التحديث"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف التقييم");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const visible = reviews.filter((review) => (filter === "all" ? true : review.status === filter));

  return (
    <div>
      <PageHeader
        title="تقييمات وأسئلة الزبائن"
        description="راجع التقييمات وانشر المناسب أو ارفضه بسبب، وأجب على أسئلة الزبائن."
      />

      <Tabs defaultValue="reviews">
        <TabsList className="mb-4">
          <TabsTrigger value="reviews">التقييمات</TabsTrigger>
          <TabsTrigger value="questions">الأسئلة والأجوبة</TabsTrigger>
        </TabsList>

        <TabsContent value="reviews">
          <ReviewRequestsPanel />

          <div className="mb-3 flex flex-wrap gap-1.5">
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={cn(
                  CHIP,
                  filter === item.key
                    ? "border-rail bg-rail text-white"
                    : "border-border bg-card text-muted-foreground hover:bg-paper-2 hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="grid place-items-center py-24">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : visible.length === 0 ? (
            <EmptyState
              icon={MessageSquareQuote}
              title="لا توجد تقييمات هنا"
              description="تقييمات زبائنك من صفحة المنتج تظهر هنا للمراجعة قبل النشر."
            />
          ) : (
            <ReviewsModerationList
              reviews={visible}
              onStatus={(payload) => statusMutation.mutate(payload)}
              onDelete={(id) => deleteMutation.mutate(id)}
              busy={statusMutation.isPending || deleteMutation.isPending}
            />
          )}
        </TabsContent>

        <TabsContent value="questions">
          <QuestionsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}