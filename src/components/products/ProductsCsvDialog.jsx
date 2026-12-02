import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Upload } from "lucide-react";
import { importProductsCsv } from "@/lib/product-fns";
import { downloadCsv } from "@/components/lists/ExportCsvButton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const HEADERS = "name,slug,sku,barcode,category,price,compare_at_price,cost_price,stock,track_inventory,is_active,tags,short_description,description,seo_title,seo_description,images,video_url,weight_grams,length_cm,width_cm,height_cm,excluded_wilayas,custom_delivery_fee,variant_size,variant_color,variant_weight,variant_sku,variant_barcode,variant_price,variant_stock,variant_image";

export default function ProductsCsvDialog({ canImport }) {
  const queryClient = useQueryClient();
  const runImport = useServerFn(importProductsCsv);
  const [open, setOpen] = useState(false);
  const [csv, setCsv] = useState("");
  const [updateExisting, setUpdateExisting] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const pickFile = async (file) => {
    if (!file) return;
    setCsv(await file.text());
  };

  const submit = async () => {
    if (!csv.trim()) {
      toast.error("الصق محتوى CSV أو اختر ملفاً");
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const outcome = await runImport({ data: { csv, update_existing: updateExisting } });
      setResult(outcome);
      await queryClient.invalidateQueries();
      toast.success(`تم استيراد ${outcome.created} منتج وتحديث ${outcome.updated}`);
    } catch (error) {
      toast.error(error?.message || "تعذر الاستيراد");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="h-9 gap-1.5 text-[12px]" disabled={!canImport}>
          <Upload className="h-3.5 w-3.5" /> استيراد CSV
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-base">استيراد المنتجات من CSV</DialogTitle>
          <DialogDescription className="text-[12px]">
            صف واحد لكل تركيبة (متغير). المنتجات تُطابَق بالـ slug أو SKU. الحد الأقصى 500 صف.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Input type="file" accept=".csv,text/csv" className="h-9 max-w-xs text-[12px]" onChange={(event) => pickFile(event.target.files?.[0])} />
            <Button type="button" variant="ghost" size="sm" className="h-8 text-[11.5px]" onClick={() => downloadCsv("products-template.csv", `${HEADERS}\n`)}>
              تحميل قالب الأعمدة
            </Button>
          </div>
          <Textarea rows={8} dir="ltr" className="font-mono text-[11px]" value={csv} onChange={(event) => setCsv(event.target.value)} placeholder={HEADERS} />
          <label className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-[12px]">
            <span>تحديث المنتجات الموجودة بنفس الـ slug / SKU</span>
            <Switch checked={updateExisting} onCheckedChange={setUpdateExisting} />
          </label>
          {result ? (
            <div className="rounded-md bg-paper-2 p-3 text-[12px]">
              <p className="font-semibold text-foreground">تمت المعالجة: {result.rows} صفاً</p>
              <p className="text-muted-foreground">جديد: {result.created} · محدّث: {result.updated}</p>
              {result.errors?.length ? (
                <ul className="mt-1 list-inside list-disc text-[11px] text-destructive">
                  {result.errors.map((error) => <li key={error}>{error}</li>)}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>إغلاق</Button>
          <Button onClick={submit} disabled={busy} className="gap-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} استيراد
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}