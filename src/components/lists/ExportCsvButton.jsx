import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const downloadCsv = (filename, csv) => {
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export default function ExportCsvButton({ fn, label = "تصدير CSV", className }) {
  const run = useServerFn(fn);
  const [busy, setBusy] = useState(false);

  const click = async () => {
    setBusy(true);
    try {
      const result = await run({ data: {} });
      if (!result?.csv) throw new Error("لا توجد بيانات للتصدير");
      downloadCsv(result.filename || "export.csv", result.csv);
      toast.success(`تم تصدير ${result.count ?? ""} سجلاً`);
    } catch (error) {
      toast.error(error?.message || "تعذر التصدير");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button type="button" variant="outline" className={className || "h-9 gap-1.5 text-[12px]"} onClick={click} disabled={busy}>
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
      {label}
    </Button>
  );
}