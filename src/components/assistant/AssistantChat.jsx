import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RotateCcw, Send, Sparkles } from "lucide-react";
import { askAssistant } from "@/lib/assistant-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "كيف حال الطلبات في آخر 30 يوماً؟",
  "أي منتجات تحتاج إعادة تعبئة؟",
  "ما هو متوسط قيمة الطلب عندي؟",
  "أعطني خطة لتحسين الأرباح هذا الأسبوع",
];

export default function AssistantChat() {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const ask = useServerFn(askAssistant);
  const endRef = useRef(null);

  const mutation = useMutation({
    mutationFn: (text) => ask({ data: { question: text } }),
    onSuccess: (result) => {
      setMessages((current) => [...current, { role: "assistant", text: result.answer }]);
    },
    onError: (error) => {
      setMessages((current) => [
        ...current,
        { role: "assistant", text: error?.message || "تعذر الوصول إلى المساعد الآن، أعد المحاولة.", error: true },
      ]);
    },
  });

  const submit = (text) => {
    const value = (text ?? question).trim();
    if (value.length < 2 || mutation.isPending) return;
    setMessages((current) => [...current, { role: "user", text: value }]);
    setQuestion("");
    mutation.mutate(value);
    requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth" }));
  };

  return (
    <div className="flex flex-col">
      <div className="min-h-[320px] space-y-3 px-4 py-4 sm:px-5">
        {messages.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line-strong bg-paper-2/60 px-4 py-5">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
              <Sparkles className="h-4 w-4 text-primary" /> اسأل عن متجرك بالعربية
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
              المساعد يقرأ طلبات آخر 30 يوماً، المخزون، الموردين والمصاريف ويجيبك بأرقام متجرك فقط.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => submit(item)}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-[11.5px] text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {messages.map((message, index) => (
          <div key={index} className={cn("flex", message.role === "user" ? "justify-start" : "justify-end")}>
            <div
              className={cn(
                "max-w-[85%] whitespace-pre-wrap rounded-lg px-3.5 py-2.5 text-[12.5px] leading-relaxed",
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : message.error
                    ? "border border-destructive/30 bg-destructive/5 text-destructive"
                    : "border border-border bg-paper-2 text-foreground",
              )}
            >
              {message.text}
            </div>
          </div>
        ))}

        {mutation.isPending ? (
          <div className="flex justify-end">
            <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-paper-2 px-3 py-2 text-[12px] text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> المساعد يقرأ بيانات متجرك…
            </span>
          </div>
        ) : null}

        <div ref={endRef} />
      </div>

      <div className="border-t border-border px-4 py-3 sm:px-5">
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <Input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="اكتب سؤالك عن الطلبات أو المخزون أو الأرباح…"
            maxLength={600}
            disabled={mutation.isPending}
          />
          <Button
            type="submit"
            className="h-9 gap-1.5 rounded-md bg-primary px-3 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
            disabled={mutation.isPending || question.trim().length < 2}
          >
            <Send className="h-3.5 w-3.5" /> إرسال
          </Button>
          {messages.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 text-muted-foreground hover:text-foreground"
              onClick={() => setMessages([])}
              aria-label="محادثة جديدة"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          ) : null}
        </form>
      </div>
    </div>
  );
}