import { useState } from "react";
import { BookOpen, Loader2, PhoneCall } from "lucide-react";
import { formatDateTime } from "@/lib/constants";
import { CALL_OUTCOMES, CALL_OUTCOME_LABELS, CONFIRMATION_SCRIPT } from "@/lib/confirmation-script";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export default function CallLogPanel({ attempts = [], canWrite, busy, onLog }) {
  const [note, setNote] = useState("");
  const [scriptOpen, setScriptOpen] = useState(false);

  const log = (outcome) => {
    onLog(outcome, note.trim());
    setNote("");
  };

  return (
    <Panel>
      <PanelHeader
        title="سجل المكالمات"
        description={attempts.length ? `${attempts.length} محاولة مسجلة` : "لا محاولة مسجلة بعد"}
        action={
          <Button
            size="sm"
            variant="ghost"
            className="gap-1.5 text-[11.5px] text-muted-foreground"
            onClick={() => setScriptOpen((open) => !open)}
          >
            <BookOpen className="h-3.5 w-3.5" /> {scriptOpen ? "إخفاء السكربت" : "سكربت التأكيد"}
          </Button>
        }
      />

      {scriptOpen ? (
        <ol className="space-y-2 border-b border-border bg-paper-2/60 px-4 py-3 sm:px-5">
          {CONFIRMATION_SCRIPT.map((step, index) => (
            <li key={step.title} className="flex gap-2">
              <span className="num mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-card text-[10px] font-semibold text-muted-foreground">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-foreground">{step.title}</p>
                <p className="text-[11.5px] leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : null}

      {canWrite ? (
        <div className="space-y-2 px-4 py-3.5 sm:px-5">
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            maxLength={400}
            placeholder="ملاحظة المكالمة (اختياري) — تُسجَّل مع المحاولة"
          />
          <div className="flex flex-wrap gap-1.5">
            {CALL_OUTCOMES.map((outcome) => (
              <button
                key={outcome.value}
                type="button"
                disabled={busy}
                onClick={() => log(outcome.value)}
                className={`rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors disabled:opacity-50 ${outcome.tone}`}
              >
                {outcome.label}
              </button>
            ))}
          </div>
          {busy ? (
            <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> جارٍ التسجيل…
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="divide-y divide-border">
        {attempts.length === 0 ? (
          <p className="px-4 py-4 text-[12px] text-muted-foreground sm:px-5">
            {canWrite ? "اختر نتيجة المكالمة أعلاه ليظهر السجل هنا." : "لم تُسجَّل محاولة مكالمة لهذا الطلب."}
          </p>
        ) : (
          attempts.map((attempt) => (
            <div key={attempt.id} className="px-4 py-2.5 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                  <PhoneCall className="h-3.5 w-3.5 text-muted-foreground" />
                  {CALL_OUTCOME_LABELS[attempt.outcome] || attempt.outcome}
                </span>
                <span className="text-[10.5px] text-muted-foreground">{formatDateTime(attempt.called_at)}</span>
              </div>
              {attempt.agent_name ? (
                <p className="mt-0.5 text-[11px] text-muted-foreground">بواسطة {attempt.agent_name}</p>
              ) : null}
              {attempt.note ? <p className="mt-0.5 text-[11.5px] text-muted-foreground">{attempt.note}</p> : null}
            </div>
          ))
        )}
      </div>
    </Panel>
  );
}