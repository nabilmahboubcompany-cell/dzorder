import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { DownloadCloud, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { previewSheet, saveSheetSync } from "@/lib/sheets-fns";
import { LOCAL_COLUMNS } from "@/lib/sheets-columns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function SheetDialog({ open, onOpenChange, sync, onSaved }) {
  const preview = useServerFn(previewSheet);
  const save = useServerFn(saveSheetSync);

  const [form, setForm] = useState({
    name: "",
    sheet_url: "",
    sheet_name: "",
    script_url: "",
    direction: "pull",
    schedule_minutes: 0,
    is_enabled: true,
  });
  const [headers, setHeaders] = useState([]);
  const [previewRows, setPreviewRows] = useState([]);
  const [columns, setColumns] = useState({});

  useEffect(() => {
    if (!open) return;
    setForm({
      name: sync?.name || "",
      sheet_url: sync?.sheet_url || "",
      sheet_name: sync?.sheet_name || "",
      script_url: sync?.script_url || "",
      direction: sync?.direction || "pull",
      schedule_minutes: sync?.schedule_minutes || 0,
      is_enabled: sync?.is_enabled !== false,
    });
    setHeaders([]);
    setPreviewRows([]);
    setColumns(
      Object.fromEntries((sync?.columns || []).map((column) => [column.local, column.remote])),
    );
  }, [open, sync]);

  const previewMutation = useMutation({
    mutationFn: () => preview({ data: { sheet_url: form.sheet_url, sheet_name: form.sheet_name } }),
    onSuccess: (result) => {
      setHeaders(result.headers);
      setPreviewRows(result.preview || []);
      setColumns((current) => {
        const next = { ...current };
        LOCAL_COLUMNS.forEach((column) => {
          if (next[column.key]) return;
          const match = result.headers.find((header) => column.aliases.includes(String(header).trim().toLowerCase()));
          if (match) next[column.key] = match;
        });
        return next;
      });
      toast.success(`قرأنا ${result.total} صفاً و${result.headers.length} عموداً`);
    },
    onError: (error) => toast.error(error?.message || "تعذّرت قراءة الجدول"),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: sync?.id,
          name: form.name,
          sheet_url: form.sheet_url,
          sheet_name: form.sheet_name,
          script_url: form.script_url,
          direction: form.direction,
          schedule_minutes: Number(form.schedule_minutes),
          is_enabled: form.is_enabled,
          columns: Object.entries(columns)
            .filter(([, remote]) => remote)
            .map(([local, remote]) => ({ local, remote })),
        },
      }),
    onSuccess: () => {
      toast.success("تم حفظ المزامنة");
      onOpenChange(false);
      onSaved?.();
    },
    onError: (error) => toast.error(error?.message || "تعذّر الحفظ"),
  });

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>{sync ? "تعديل مزامنة الجدول" : "مزامنة جدول جديد"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label className="text-[12px]">اسم المزامنة</Label>
              <Input value={form.name} onChange={(event) => set("name", event.target.value)} placeholder="أسعار ومخزون" className="mt-1 h-9 text-[12.5px]" />
            </div>
            <div>
              <Label className="text-[12px]">اسم الورقة (اختياري)</Label>
              <Input value={form.sheet_name} onChange={(event) => set("sheet_name", event.target.value)} placeholder="Sheet1" className="mt-1 h-9 text-[12.5px]" />
            </div>
          </div>

          <div>
            <Label className="text-[12px]">رابط الجدول</Label>
            <Input dir="ltr" value={form.sheet_url} onChange={(event) => set("sheet_url", event.target.value)} placeholder="https://docs.google.com/spreadsheets/d/…" className="mt-1 h-9 font-mono text-[11.5px]" />
            <p className="mt-1 text-[11px] text-muted-foreground">شارك الجدول للعرض أو انسخ رابط النشر بصيغة CSV.</p>
          </div>

          <div>
            <Label className="text-[12px]">رابط Apps Script (للكتابة في الجدول)</Label>
            <Input dir="ltr" value={form.script_url} onChange={(event) => set("script_url", event.target.value)} placeholder="https://script.google.com/macros/s/…/exec" className="mt-1 h-9 font-mono text-[11.5px]" />
            <p className="mt-1 text-[11px] text-muted-foreground">مطلوب فقط عند اختيار «دفع» أو «ثنائي الاتجاه».</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label className="text-[12px]">الاتجاه</Label>
              <Select value={form.direction} onValueChange={(value) => set("direction", value)}>
                <SelectTrigger className="mt-1 h-9 text-[12px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pull">سحب من الجدول</SelectItem>
                  <SelectItem value="push">دفع إلى الجدول</SelectItem>
                  <SelectItem value="two_way">ثنائي الاتجاه</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[12px]">الجدولة</Label>
              <Select value={String(form.schedule_minutes)} onValueChange={(value) => set("schedule_minutes", Number(value))}>
                <SelectTrigger className="mt-1 h-9 text-[12px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">يدوي</SelectItem>
                  <SelectItem value="15">كل 15 دقيقة</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[12px]">الحالة</Label>
              <div className="mt-2 flex items-center gap-2 text-[12px]">
                <Switch checked={form.is_enabled} onCheckedChange={(value) => set("is_enabled", value)} />
                {form.is_enabled ? "مفعّلة" : "معطّلة"}
              </div>
            </div>
          </div>

          <div className="rounded-md border border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[12px] font-semibold">ربط الأعمدة</p>
                <p className="text-[11px] text-muted-foreground">اقرأ الجدول أولاً لاختيار عمود كل حقل.</p>
              </div>
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => previewMutation.mutate()} disabled={previewMutation.isPending || !form.sheet_url}>
                {previewMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <DownloadCloud className="h-3.5 w-3.5" />}
                قراءة الأعمدة
              </Button>
            </div>

            {headers.length ? (
              <>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {LOCAL_COLUMNS.map((column) => (
                    <div key={column.key}>
                      <Label className="text-[11px]">{column.label}</Label>
                      <Select value={columns[column.key] || "none"} onValueChange={(value) => setColumns({ ...columns, [column.key]: value === "none" ? "" : value })}>
                        <SelectTrigger className="mt-1 h-8 text-[11.5px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">— غير مرتبط —</SelectItem>
                          {headers.map((header) => (
                            <SelectItem key={header} value={header}>{header || "عمود بدون اسم"}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[420px] text-right text-[11px]">
                    <thead className="text-muted-foreground">
                      <tr>{headers.slice(0, 6).map((header) => <th key={header} className="px-2 py-1 font-medium">{header}</th>)}</tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row, index) => (
                        <tr key={index} className="border-t border-border">
                          {headers.slice(0, 6).map((header, cellIndex) => (
                            <td key={header} className="max-w-[140px] truncate px-2 py-1">{row[cellIndex] || "—"}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : null}
          </div>

          <Button className="w-full" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || form.name.trim().length < 2 || !form.sheet_url}>
            {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            حفظ المزامنة
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}