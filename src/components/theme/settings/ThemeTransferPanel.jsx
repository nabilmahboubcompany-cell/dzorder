import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { validateBundle } from "@/lib/theme-tokens";
import { cn } from "@/lib/utils";

// تصدير واستيراد السمة كملف JSON مع تحقق الإصدار وتأكيد المتجر الآخر.
export default function ThemeTransferPanel({ onExport, onImport, pending, storeName }) {
  const inputRef = useRef(null);
  const [message, setMessage] = useState(null);
  const [foreign, setForeign] = useState(null);
  const [exporting, setExporting] = useState(false);

  const download = async () => {
    setExporting(true);
    setMessage(null);
    try {
      const bundle = await onExport();
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `dzorder-theme-${(storeName || "store").replace(/\s+/g, "-")}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMessage({ tone: "ok", text: "تم تنزيل ملف السمة (السمة + قوالب الصفحات + إعدادات المقاطع)." });
    } catch (error) {
      setMessage({ tone: "error", text: error?.message || "تعذّر تصدير السمة." });
    } finally {
      setExporting(false);
    }
  };

  const read = async (file) => {
    setForeign(null);
    setMessage(null);
    try {
      const raw = JSON.parse(await file.text());
      const check = validateBundle(raw);
      if (!check.ok) {
        setMessage({ tone: "error", text: check.error });
        return;
      }
      const result = await onImport(raw, false);
      if (result?.needs_confirm) {
        setForeign({ bundle: raw, text: result.message });
        return;
      }
      setMessage({
        tone: "ok",
        text: `تم استيراد السمة${result?.templates ? ` مع ${result.templates} قالب صفحة` : ""}${result?.presets ? ` و${result.presets} إعداد مقطع` : ""}.`,
      });
    } catch (error) {
      setMessage({ tone: "error", text: error?.message || "تعذّر قراءة الملف. تأكد أنه ملف JSON صالح." });
    }
  };

  const confirmForeign = async () => {
    if (!foreign) return;
    try {
      const result = await onImport(foreign.bundle, true);
      setMessage({ tone: "ok", text: result?.needs_confirm ? "لم يتم الاستيراد." : "تم استيراد السمة من المتجر الآخر بعد التأكيد." });
      setForeign(null);
    } catch (error) {
      setMessage({ tone: "error", text: error?.message || "تعذّر الاستيراد." });
    }
  };

  return (
    <Panel>
      <PanelHeader title="تصدير واستيراد" description="ملف JSON واحد للسمة والقوالب والمقاطع" />
      <div className="space-y-2.5 p-4">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" className="h-8 text-[11.5px]" onClick={download} disabled={exporting || pending}>
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            تنزيل ملف السمة
          </Button>
          <Button size="sm" variant="outline" className="h-8 text-[11.5px]" onClick={() => inputRef.current?.click()} disabled={pending}>
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            رفع ملف
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) read(file);
            }}
          />
        </div>

        {message ? (
          <p
            className={cn(
              "flex items-start gap-1.5 rounded-md p-2 text-[11px] leading-relaxed",
              message.tone === "error" ? "bg-danger-50 text-danger-800" : "bg-success-50 text-success-800",
            )}
          >
            {message.tone === "error" ? <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
            {message.text}
          </p>
        ) : null}

        {foreign ? (
          <div className="rounded-md border border-warning-200 bg-warning-50 p-2.5">
            <p className="text-[11px] leading-relaxed text-warning-800">{foreign.text}</p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" className="h-7 text-[11px]" onClick={confirmForeign} disabled={pending}>
                استورد على أي حال
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => setForeign(null)}>
                إلغاء
              </Button>
            </div>
          </div>
        ) : null}

        <p className="text-[10.5px] leading-relaxed text-muted-foreground">
          الاستيراد يستبدل سمة متجرك الحالية ويحدّث قوالب الصفحات وإعدادات المقاطع. كل استيراد يُسجّل إصداراً جديداً.
        </p>
      </div>
    </Panel>
  );
}