import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Link2, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { fetchImportSource, importCustomers, importOrders, importProducts } from "@/lib/import-fns";
import {
  CUSTOMER_FIELDS,
  MAX_IMPORT_ROWS,
  ORDER_FIELDS,
  PRODUCT_FIELDS,
  autoMapHeaders,
  buildRecords,
  buildTemplateCsv,
  parseCsv,
  validateCustomerRecord,
  validateOrderRecord,
  validateProductRecord,
} from "@/lib/csv";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";

const TYPE_META = {
  products: { label: "المنتجات", fields: PRODUCT_FIELDS, validate: validateProductRecord, template: "dzorder-products-template.csv" },
  customers: { label: "الزبائن", fields: CUSTOMER_FIELDS, validate: validateCustomerRecord, template: "dzorder-customers-template.csv" },
  orders: { label: "الطلبات", fields: ORDER_FIELDS, validate: validateOrderRecord, template: "dzorder-orders-template.csv" },
};

const PLATFORMS = [
  { value: "custom", label: "ملف عام / منصة أخرى" },
  { value: "shopify", label: "Shopify" },
  { value: "woocommerce", label: "WooCommerce" },
  { value: "youcan", label: "YouCan" },
];

const downloadCsv = (fileName, text) => {
  const blob = new Blob([`\uFEFF${text}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

const errorReportCsv = (errors) =>
  ["السطر,الخطأ", ...errors.map((message) => `"${String(message).replace(/"/g, '""')}"`)].join("\n");

export default function ImportWizard({ type }) {
  const meta = TYPE_META[type] || TYPE_META.products;
  const fields = meta.fields;
  const runImport = useServerFn(
    type === "products" ? importProducts : type === "customers" ? importCustomers : importOrders,
  );
  const fetchSource = useServerFn(fetchImportSource);

  const [platform, setPlatform] = useState("custom");
  const [source, setSource] = useState("file");
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState([]);
  const [rows, setRows] = useState([]);
  const [mapping, setMapping] = useState({});
  const [updateExisting, setUpdateExisting] = useState(false);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [fetching, setFetching] = useState(false);

  const records = useMemo(() => (rows.length ? buildRecords(rows, mapping, fields) : []), [rows, mapping, fields]);
  const preview = useMemo(
    () => records.map((record) => ({ record, errors: meta.validate(record) })),
    [records, meta],
  );
  const invalidCount = preview.filter((row) => row.errors.length).length;
  const validCount = preview.length - invalidCount;

  const reset = () => {
    setUrl("");
    setFileName("");
    setHeaders([]);
    setRows([]);
    setMapping({});
    setResult(null);
    setUpdateExisting(false);
  };

  const applySource = (nextHeaders, nextRows, label) => {
    setResult(null);
    setFileName(label);
    setHeaders(nextHeaders);
    setRows(nextRows);
    setMapping(autoMapHeaders(nextHeaders, fields, platform));
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error("حجم الملف كبير جداً (الحد 2 ميغابايت)");
    const text = await file.text();
    const parsed = parseCsv(text);
    if (!parsed.headers.length) return toast.error("تعذّر قراءة الملف — تأكد أنه CSV بترميز UTF-8");
    if (parsed.rows.length > MAX_IMPORT_ROWS) {
      return toast.error(`الحد الأقصى ${MAX_IMPORT_ROWS} صفاً في الملف الواحد. قسّم الملف إلى دفعات.`);
    }
    applySource(parsed.headers, parsed.rows, file.name);
  };

  const onFetch = async () => {
    if (url.trim().length < 8) return toast.error("ألصق رابط الملف أو الـ API أولاً");
    setFetching(true);
    try {
      const response = await fetchSource({ data: { platform, url: url.trim() } });
      if (!response.rows.length) return toast.error("لم يصل أي صف من الرابط");
      applySource(response.headers, response.rows, url.trim().slice(0, 80));
      toast.success(`تم جلب ${response.total} صفاً`);
    } catch (error) {
      toast.error(error?.message || "تعذّر جلب البيانات من الرابط");
    } finally {
      setFetching(false);
    }
  };

  const missingRequired = fields.filter(
    (field) => field.required && (mapping[field.key] === "" || mapping[field.key] === undefined),
  );

  const confirm = async () => {
    if (!rows.length) return;
    if (missingRequired.length) {
      return toast.error(`اربط الأعمدة الإلزامية: ${missingRequired.map((field) => field.label).join("، ")}`);
    }
    setBusy(true);
    try {
      const response = await runImport({
        data: { rows: records, file_name: fileName, update_existing: updateExisting },
      });
      setResult(response);
      toast.success(`تم استيراد ${response.success} من ${response.total} صفاً`);
    } catch (error) {
      toast.error(error?.message || "تعذّر تنفيذ الاستيراد");
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <Panel>
        <PanelHeader
          title="نتيجة الاستيراد"
          description={`${meta.label} — ${fileName || "ملف بدون اسم"}`}
          action={
            result.errors?.length ? (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={() => downloadCsv(`import-errors-${Date.now()}.csv`, errorReportCsv(result.errors))}
              >
                <Download className="h-3.5 w-3.5" /> تقرير الأخطاء
              </Button>
            ) : null
          }
        />
        <div className="p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "إجمالي", value: result.total },
              { label: "ناجح", value: result.success },
              { label: "متجاوز", value: result.skipped },
              { label: "فاشل", value: result.failed },
            ].map((item) => (
              <div key={item.label} className="rounded-md border border-border bg-paper-2/50 p-3 text-center">
                <p className="num text-xl font-bold">{item.value}</p>
                <p className="text-[11px] text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11.5px] text-muted-foreground">
            جديد: {result.created} · محدّث: {result.updated}
            {result.customers_created ? ` · زبائن جدد: ${result.customers_created}` : ""}
            {result.categories_created ? ` · فئات جديدة: ${result.categories_created}` : ""}
          </p>

          {result.errors?.length ? (
            <div className="mt-3 max-h-60 overflow-y-auto rounded-md border border-border bg-paper-2/40 p-3">
              <p className="text-[11.5px] font-semibold">ملاحظات صفّية ({result.errors.length})</p>
              <ul className="mt-1 space-y-1 text-[11px] text-muted-foreground">
                {result.errors.map((message, index) => (
                  <li key={`${index}-${message}`}>• {message}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <Button className="mt-4" onClick={reset}>استيراد ملف آخر</Button>
        </div>
      </Panel>
    );
  }

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title={`استيراد ${meta.label}`}
          description={`من ملف CSV أو رابط API — حتى ${MAX_IMPORT_ROWS} صفاً، مع معاينة قبل التأكيد`}
          action={
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => downloadCsv(meta.template, buildTemplateCsv(fields))}
            >
              <Download className="h-3.5 w-3.5" /> قالب CSV
            </Button>
          }
        />
        <div className="space-y-4 p-4 sm:p-5">
          <div>
            <Label className="text-[12px]">المنصة المصدر</Label>
            <Select value={platform} onValueChange={(value) => { setPlatform(value); if (rows.length) setMapping(autoMapHeaders(headers, fields, value)); }}>
              <SelectTrigger className="mt-1 h-9 text-[12px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PLATFORMS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="mt-1 text-[11px] text-muted-foreground">
              اختيار المنصة يملأ ربط الأعمدة تلقائياً بأسماء أعمدة التصدير المعتادة.
            </p>
          </div>

          <div className="flex gap-1 rounded-md border border-border bg-paper-2/40 p-1">
            {[
              { value: "file", label: "ملف CSV", icon: FileSpreadsheet },
              { value: "url", label: "رابط API أو ملف", icon: Link2 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setSource(tab.value)}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-1.5 rounded px-3 py-1.5 text-[11.5px] font-semibold transition-colors",
                    source === tab.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" /> {tab.label}
                </button>
              );
            })}
          </div>

          {source === "file" ? (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-line-strong bg-paper-2/30 px-4 py-6 text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-paper-2">
              <Upload className="h-4 w-4" /> اختيار ملف CSV
              <input type="file" accept=".csv,text/csv" className="hidden" onChange={onFile} />
            </label>
          ) : (
            <div>
              <Label className="text-[12px]">الرابط</Label>
              <div className="mt-1 flex flex-wrap gap-2">
                <Input
                  dir="ltr"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://store.com/products.json أو رابط CSV"
                  className="h-9 min-w-[220px] flex-1 font-mono text-[11.5px]"
                />
                <Button className="gap-1.5" onClick={onFetch} disabled={fetching}>
                  {fetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  جلب
                </Button>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                يقبل CSV أو JSON (قائمة أو {`{ data: [...] }`}). الرابط يجب أن يكون HTTPS عاماً.
              </p>
            </div>
          )}

          {fileName ? (
            <p className="rounded-md bg-paper-2 px-3 py-2 text-[11.5px] text-muted-foreground">
              {fileName} — {rows.length} صفاً · {headers.length} عموداً
            </p>
          ) : null}
        </div>
      </Panel>

      {rows.length ? (
        <>
          <Panel>
            <PanelHeader title="ربط الأعمدة" description="طابق كل حقل في DzOrder مع العمود المقابل" />
            <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 sm:p-5">
              {fields.map((field) => (
                <div key={field.key}>
                  <Label className="text-[11.5px]">
                    {field.label}
                    {field.required ? <span className="text-destructive"> *</span> : null}
                  </Label>
                  <Select
                    value={mapping[field.key] === "" || mapping[field.key] === undefined ? "none" : String(mapping[field.key])}
                    onValueChange={(value) => setMapping({ ...mapping, [field.key]: value === "none" ? "" : Number(value) })}
                  >
                    <SelectTrigger className="mt-1 h-9 text-[11.5px]"><SelectValue placeholder="اختر العمود" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">— غير مرتبط —</SelectItem>
                      {headers.map((header, index) => (
                        <SelectItem key={`${header}-${index}`} value={String(index)}>
                          {header || `عمود ${index + 1}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title="معاينة أول 10 صفوف"
              description={`${validCount} صالح · ${invalidCount} يحتاج تصحيحاً — الصفوف غير الصالحة لن تُستورد`}
              action={
                invalidCount ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() =>
                      downloadCsv(
                        `preview-errors-${Date.now()}.csv`,
                        errorReportCsv(preview.flatMap((row, index) => row.errors.map((error) => `الصف ${index + 2}: ${error}`))),
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" /> تنزيل الأخطاء
                  </Button>
                ) : null
              }
            />
            <div className="overflow-x-auto p-4 sm:p-5">
              <table className="w-full min-w-[620px] text-right text-[11.5px]">
                <thead>
                  <tr className="border-b border-border text-[10.5px] text-muted-foreground">
                    <th className="px-2 py-2">#</th>
                    {fields.map((field) => <th key={field.key} className="px-2 py-2 font-medium">{field.label}</th>)}
                    <th className="px-2 py-2 font-medium">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(0, 10).map((row, index) => (
                    <tr key={index} className="border-b border-border last:border-0">
                      <td className="num px-2 py-2 text-muted-foreground">{index + 2}</td>
                      {fields.map((field) => (
                        <td key={field.key} className="max-w-[150px] truncate px-2 py-2">{row.record[field.key] || "—"}</td>
                      ))}
                      <td className="px-2 py-2">
                        {row.errors.length ? (
                          <span className="flex items-center gap-1 text-[10px] text-destructive">
                            <AlertCircle className="h-3 w-3" /> {row.errors[0]}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] text-emerald-600">
                            <CheckCircle2 className="h-3 w-3" /> سليم
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.length > 10 ? (
                <p className="mt-2 text-[11px] text-muted-foreground">تُعرض أول 10 صفوف من {preview.length}.</p>
              ) : null}
            </div>

            {type !== "orders" ? (
              <label className="mx-4 mb-4 flex items-start gap-2 rounded-md border border-border bg-paper-2/40 p-3 text-[11px] text-muted-foreground sm:mx-5">
                <Checkbox checked={updateExisting} onCheckedChange={(value) => setUpdateExisting(!!value)} className="mt-0.5" />
                <span>
                  تحديث السجلات الموجودة عند تطابق {type === "products" ? "الاسم أو رمز SKU" : "رقم الهاتف"} بدلاً من تجاوزها.
                </span>
              </label>
            ) : null}

            <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3 sm:px-5">
              <Button className="gap-2" onClick={confirm} disabled={busy || !validCount}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                تأكيد الاستيراد ({validCount})
              </Button>
              <Button variant="outline" onClick={reset} disabled={busy}>إلغاء</Button>
            </div>
          </Panel>
        </>
      ) : null}
    </div>
  );
}