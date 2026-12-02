import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { EyeOff, Loader2, MessageSquareReply, Send } from "lucide-react";
import { toast } from "sonner";
import { answerProductQuestion, listStoreQuestions, setQuestionStatus } from "@/lib/questions-fns";
import { Button } from "@/components/ui/button";
import { EmptyState, Panel } from "@/components/dashboard/ui";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const STATUS_META = {
  pending: { label: "بانتظار الإجابة", className: "chip-warning" },
  published: { label: "منشور", className: "chip-success" },
  hidden: { label: "مخفي", className: "chip-neutral" },
};

export default function QuestionsPanel() {
  const queryClient = useQueryClient();
  const fetchQuestions = useServerFn(listStoreQuestions);
  const answer = useServerFn(answerProductQuestion);
  const changeStatus = useServerFn(setQuestionStatus);
  const [drafts, setDrafts] = useState({});

  const { data: questions = [], isLoading } = useQuery({
    queryKey: ["store-questions"],
    queryFn: () => fetchQuestions(),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["store-questions"] });

  const answerMutation = useMutation({
    mutationFn: (payload) => answer({ data: payload }),
    onSuccess: (_, payload) => {
      toast.success("تم نشر الإجابة");
      setDrafts((prev) => ({ ...prev, [payload.id]: "" }));
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر نشر الإجابة"),
  });

  const statusMutation = useMutation({
    mutationFn: (payload) => changeStatus({ data: payload }),
    onSuccess: () => refresh(),
    onError: (error) => toast.error(error?.message || "تعذر تحديث السؤال"),
  });

  if (isLoading) {
    return (
      <div className="grid place-items-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  if (!questions.length) {
    return (
      <EmptyState
        icon={MessageSquareReply}
        title="لا أسئلة بعد"
        description="أسئلة الزبائن من صفحة المنتج تظهر هنا، تجيب عليها ثم تنشرها."
      />
    );
  }

  return (
    <Panel>
      <div className="divide-y divide-border">
        {questions.map((item) => {
          const meta = STATUS_META[item.status] || STATUS_META.pending;
          const draft = drafts[item.id] ?? "";
          return (
            <div key={item.id} className="px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[13px] font-semibold text-foreground">{item.product_name || "منتج"}</p>
                <span className={cn("rounded-full px-2 py-[2px] text-[10px] font-semibold", meta.className)}>
                  {meta.label}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {item.customer_name} · <span className="num">{item.phone}</span>
                </span>
              </div>

              <p className="mt-2 rounded-md bg-paper-2 px-2.5 py-2 text-[12.5px] leading-relaxed text-foreground">
                {item.question}
              </p>

              {item.answer ? (
                <p className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-muted-foreground">
                  <MessageSquareReply className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  {item.answer}
                </p>
              ) : null}

              <div className="mt-2 flex flex-col gap-1.5 sm:flex-row">
                <Textarea
                  rows={2}
                  maxLength={600}
                  value={draft}
                  placeholder="اكتب إجابتك…"
                  onChange={(event) => setDrafts((prev) => ({ ...prev, [item.id]: event.target.value }))}
                  className="text-[12px]"
                />
                <div className="flex shrink-0 flex-col gap-1.5">
                  <Button
                    size="sm"
                    className="h-8 gap-1.5 text-[11.5px]"
                    disabled={!draft.trim() || answerMutation.isPending}
                    onClick={() => answerMutation.mutate({ id: item.id, answer: draft.trim() })}
                  >
                    {answerMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    نشر الإجابة
                  </Button>
                  {item.status === "published" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-[11.5px]"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ id: item.id, status: "hidden" })}
                    >
                      <EyeOff className="h-3.5 w-3.5" /> إخفاء
                    </Button>
                  ) : item.answer ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-[11.5px]"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ id: item.id, status: "published" })}
                    >
                      نشر
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}