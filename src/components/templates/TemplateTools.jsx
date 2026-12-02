import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, FileJson, Save, Trash2, Upload } from "lucide-react";
import { deletePreset, exportTemplate, importTemplate, saveCustomTemplate } from "@/lib/templates-fns";
import { downloadCsv } from "@/components/lists/ExportCsvButton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function TemplateTools({ surface, presets, onApplied }) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveCustomTemplate);
  const importOne = useServerFn(importTemplate);
  const removePreset = useServerFn(deletePreset);
  const exportOne = useServerFn(exportTemplate);
  const [saveOpen, setSaveOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [name, setName] = useState("");
  const [json, setJson] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["template-gallery"] });
    onApplied?.();
  };

  const saveCurrent = async () => {
    if (!name.trim()) {
      toast.error("اكتب اسم القالب");
      return;
    }
    setBusy(true);
    try {
      await save({ data: { name: name.trim(), surface } });
      await refresh();
      setName("");
      setSaveOpen(false);
      toast.success("تم حفظ القالب من متجرك");
    } catch (error) {
      toast.error(error?.message || "تعذر حفظ القالب");
    } finally {
      setBusy(false);
    }
  };

  const doImport = async () => {
    if (!json.trim()) {
      toast.error("الصق محتوى JSON أو اختر ملفاً");
      return;
    }
    setBusy(true);
    try {
      const result = await importOne({ data: { json } });
      await refresh();
      setJson("");
      setImportOpen(false);
      toast.success(`تم استيراد القالب (${result.sections} قسم)`);
    } catch (error) {
      toast.error(error?.message || "تعذر استيراد القالب");
    } finally {
      setBusy(false);
    }
  };

  const exportCurrent = async (presetId) => {
    try {
      const result = await exportOne({ data: { surface, ...(presetId ? { preset_id: presetId } : {}) } });
      const blob = new Blob([result.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("تم تصدير القالب");
    } catch (error) {
      toast.error(error?.message || "تعذر التصدير");
    }
  };

  const deleteOne = async (presetId) => {
    try {
      await removePreset({ data: { preset_id: presetId } });
      await refresh();
      toast.success("تم حذف القالب");
    } catch (error) {
      toast.error(error?.message || "تعذر الحذف");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-[11.5px]" onClick={() => setSaveOpen(true)}>
          <Save className="h-3.5 w-3.5" /> حفظ قالب من متجري
        </Button>
        <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-[11.5px]" onClick={() => setImportOpen(true)}>
          <Upload className="h-3.5 w-3.5" /> استيراد JSON
        </Button>
        <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-[11.5px]" onClick={() => exportCurrent()}>
          <Download className="h-3.5 w-3.5" /> تصدير الحالي
        </Button>
      </div>

      {presets.length ? (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {presets.map((preset) => (
            <li key={preset.id} className="flex items-center gap-2 px-3 py-2">
              <FileJson className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-medium text-foreground">{preset.name}</p>
                <p className="text-[10.5px] text-muted-foreground">
                  {preset.sections_count} قسم · {preset.source === "imported" ? "مستورد" : "محفوظ من متجرك"}
                </p>
              </div>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => exportCurrent(preset.id)} aria-label="تصدير">
                <Download className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteOne(preset.id)} aria-label="حذف">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed border-line-strong px-3 py-4 text-center text-[11.5px] text-muted-foreground">
          لا توجد قوالب مخصصة بعد. احفظ تصميم متجرك الحالي كقالب لإعادة استخدامه.
        </p>
      )}

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="text-base">حفظ قالب مخصص</DialogTitle></DialogHeader>
          <div className="space-y-1.5">
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="اسم القالب" />
            <p className="text-[11px] text-muted-foreground">يُحفظ هيكل الصفحة الحالية وهوية الألوان والخط.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveOpen(false)}>إلغاء</Button>
            <Button onClick={saveCurrent} disabled={busy}>حفظ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base">استيراد قالب JSON</DialogTitle>
            <DialogDescription className="text-[12px]">يُفحص الملف ويُعاد ضبط أي قسم غير معروف قبل الحفظ.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Input type="file" accept="application/json,.json" onChange={async (event) => {
              const file = event.target.files?.[0];
              if (file) setJson(await file.text());
            }} />
            <Textarea rows={8} dir="ltr" className="font-mono text-[11px]" value={json} onChange={(event) => setJson(event.target.value)} placeholder='{"format":"dzorder-template","document":{"sections":[]}}' />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>إلغاء</Button>
            <Button onClick={doImport} disabled={busy}>استيراد</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}