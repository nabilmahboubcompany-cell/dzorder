import { useEffect, useState } from "react";
import { Check, Link2, Loader2, ScanBarcode, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const label = "mb-1.5 block text-[12px] font-medium text-muted-foreground";

export default function BarcodeAliasForm({ products = [], searching = false, onSearch, onSubmit, saving = false }) {
  const [code, setCode] = useState("");
  const [query, setQuery] = useState("");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => onSearch?.(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query, onSearch]);

  const selected = products.find((product) => product.id === productId) || null;

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!code.trim()) {
      setError("امسح أو اكتب الكود أولاً");
      return;
    }
    if (!productId) {
      setError("اختر المنتج الذي تريد ربط الكود به");
      return;
    }
    try {
      await onSubmit?.({
        code: code.trim(),
        product_id: productId,
        variant_id: variantId || "",
        note: note.trim(),
      });
      setCode("");
      setNote("");
      setProductId("");
      setVariantId("");
      setQuery("");
    } catch (submitError) {
      setError(String(submitError?.message || "تعذر ربط الكود"));
    }
  };

  return (
    <Panel>
      <PanelHeader title="ربط كود بمنتج" description="امسح الكود ثم اختر المنتج أو خياره." />
      <form onSubmit={submit} className="space-y-4 p-4 sm:p-5">
        <div>
          <span className={label}>كود الباركود</span>
          <div className="relative">
            <ScanBarcode className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-muted-foreground" />
            <Input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="6111234567890"
              dir="ltr"
              autoComplete="off"
              autoFocus
              maxLength={80}
              className="num h-11 ps-9 font-mono"
            />
          </div>
        </div>

        <div>
          <span className={label}>المنتج</span>
          <div className="relative">
            <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ابحث باسم المنتج أو رمزه"
              className="h-10 ps-9 text-[13px]"
            />
          </div>
          <div className="mt-2 max-h-48 overflow-auto rounded-md border border-border">
            {searching ? (
              <p className="p-3 text-[12px] text-muted-foreground">جارٍ البحث…</p>
            ) : products.length === 0 ? (
              <p className="p-3 text-[12px] text-muted-foreground">لا توجد منتجات مطابقة</p>
            ) : (
              products.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => {
                    setProductId(product.id);
                    setVariantId("");
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 border-b border-border px-3 py-2 text-start text-[12.5px] last:border-b-0 hover:bg-paper-2",
                    productId === product.id && "bg-accent font-medium text-accent-foreground",
                  )}
                >
                  <span className="truncate">{product.name}</span>
                  {productId === product.id ? <Check className="h-3.5 w-3.5 shrink-0" /> : null}
                </button>
              ))
            )}
          </div>
        </div>

        {selected && selected.variants.length > 0 ? (
          <div>
            <span className={label}>الخيار (اختياري)</span>
            <Select value={variantId || "base"} onValueChange={(value) => setVariantId(value === "base" ? "" : value)}>
              <SelectTrigger className="h-10 text-[13px]">
                <SelectValue placeholder="بدون خيار" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="base">بدون خيار — المنتج كامل</SelectItem>
                {selected.variants.map((variant) => (
                  <SelectItem key={variant.id} value={variant.id}>
                    {variant.label || variant.barcode || "خيار"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div>
          <span className={label}>ملاحظة (اختياري)</span>
          <Input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="مثال: كود العلبة القديمة"
            maxLength={200}
            className="h-10 text-[13px]"
          />
        </div>

        {error ? (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-[12px] leading-relaxed text-destructive">{error}</p>
        ) : null}

        <Button type="submit" disabled={saving} className="w-full">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
          ربط الكود
        </Button>
      </form>
    </Panel>
  );
}