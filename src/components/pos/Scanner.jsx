import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckCircle2, Package } from "lucide-react";
import { barcodeLookup } from "@/lib/pos-fns";
import { formatMoney } from "@/lib/constants";
import { playScanTone } from "@/lib/pos-sound";
import BarcodeInput from "@/components/pos/BarcodeInput";

export default function Scanner() {
  const lookup = useServerFn(barcodeLookup);
  const inputRef = useRef(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [recent, setRecent] = useState([]);

  const focusField = () => inputRef.current?.focus();

  const handleScan = async (value) => {
    setBusy(true);
    setError("");
    try {
      const found = await lookup({ data: { code: value } });
      setCode("");
      if (!found?.found) {
        playScanTone("fail");
        setResult(null);
        setError(found?.message || "لم يُعثر على المنتج");
        return;
      }
      playScanTone("ok");
      setResult(found);
      setRecent((current) =>
        [
          { code: value, name: found.product?.name || "", at: Date.now() },
          ...current.filter((item) => item.code !== value),
        ].slice(0, 5),
      );
    } catch (scanError) {
      playScanTone("fail");
      setResult(null);
      setError(scanError?.message || "لم يُعثر على المنتج");
    } finally {
      setBusy(false);
      focusField();
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-border bg-card p-4">
        <BarcodeInput
          ref={inputRef}
          value={code}
          onChange={setCode}
          onSubmit={handleScan}
          autoFocus
          disabled={busy}
          placeholder="امسح الباركود — الحقل يبقى جاهزاً للمسح التالي"
        />
        <p className="mt-2 text-[11.5px] text-muted-foreground">
          يبحث في أكواد الباركود المخصّصة، ثم SKU، ثم باركود المنتج.
        </p>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-card px-3 py-2.5 text-[12.5px] text-destructive">
          <AlertTriangle className="h-4 w-4" />
          {error}
        </div>
      ) : null}

      {result?.product ? (
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-start gap-3">
            {result.product.image ? (
              <img src={result.product.image} alt="" className="h-16 w-16 rounded-md object-cover" />
            ) : (
              <span className="grid h-16 w-16 place-items-center rounded-md bg-paper-2 text-muted-foreground/60">
                <Package className="h-6 w-6" strokeWidth={1.5} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                {result.product.name}
              </p>
              <p className="num mt-0.5 text-[12.5px] text-primary">{formatMoney(result.product.price)}</p>
              <p className="num mt-0.5 text-[11.5px] text-muted-foreground">
                المخزون: {result.product.stock_quantity}
                {result.product.sku ? ` · ${result.product.sku}` : ""}
              </p>
              {result.variant ? (
                <p className="mt-1 text-[11.5px] text-foreground">الخيار: {result.variant.label || "—"}</p>
              ) : null}
            </div>
          </div>

          {!result.variant && result.variants?.length ? (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-2">
              {result.variants.map((variant) => (
                <span
                  key={variant.id}
                  className="rounded-md border border-border px-2 py-1 text-[11px] text-foreground"
                >
                  {variant.label || "خيار"}
                  <span className="num ms-1 text-muted-foreground">{variant.stock_quantity}</span>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {recent.length ? (
        <div className="rounded-lg border border-border bg-card">
          <p className="border-b border-border px-4 py-2.5 text-[12px] font-semibold text-foreground">آخر عمليات المسح</p>
          <ul className="divide-y divide-border">
            {recent.map((item) => (
              <li key={`${item.code}-${item.at}`} className="flex items-center justify-between gap-2 px-4 py-2 text-[12px]">
                <span className="truncate text-foreground">{item.name}</span>
                <span className="num text-muted-foreground" dir="ltr">
                  {item.code}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}