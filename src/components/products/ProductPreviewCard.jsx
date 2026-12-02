import { Image } from "@/components/ui/image";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/constants";

export default function ProductPreviewCard({ form, rows, store }) {
  const price = Number(form.price) || 0;
  const compare = Number(form.compare_at_price) || 0;
  const image = form.images?.[0] || "";
  const stock = form.has_variants
    ? rows.reduce((sum, row) => sum + (Number(row.stock_quantity) || 0), 0)
    : Number(form.stock_quantity) || 0;
  const discount = compare > price && compare > 0 ? Math.round(((compare - price) / compare) * 100) : 0;

  return (
    <Card className="sticky top-4 overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-[13px] font-semibold text-muted-foreground">معاينة مباشرة</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 p-4 pt-0">
        <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-border bg-paper-2">
          {image ? (
            <Image src={image} alt={form.name || "معاينة المنتج"} className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center text-[11.5px] text-muted-foreground">لا توجد صورة بعد</div>
          )}
          {discount > 0 ? (
            <span className="absolute end-2 top-2 rounded-full bg-destructive px-2 py-0.5 text-[10.5px] font-semibold text-white">-{discount}%</span>
          ) : null}
          {form.publish_status === "draft" ? (
            <span className="absolute start-2 top-2 rounded-full bg-black/75 px-2 py-0.5 text-[10.5px] font-semibold text-white">مسودة</span>
          ) : null}
          {form.is_featured ? (
            <span className="absolute start-2 bottom-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10.5px] font-semibold text-black">مميز</span>
          ) : null}
        </div>

        <div>
          <p className="text-[10.5px] uppercase tracking-wide text-muted-foreground">{store?.name || "متجرك"}</p>
          <p className="line-clamp-2 font-display text-[15px] font-semibold leading-snug text-foreground">{form.name || "اسم المنتج"}</p>
          <p className="mt-0.5 line-clamp-2 text-[11.5px] text-muted-foreground">{form.short_description || "الوصف القصير يظهر هنا."}</p>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="num font-display text-[18px] font-bold text-foreground">{formatMoney(price)}</span>
          {compare > price ? <span className="num text-[11.5px] text-muted-foreground line-through">{formatMoney(compare)}</span> : null}
        </div>

        <div className="flex flex-wrap gap-1">
          {(form.tags || []).slice(0, 4).map((tag) => (
            <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
          ))}
        </div>

        <div className="flex items-center justify-between rounded-md bg-paper-2 px-2.5 py-1.5 text-[11px]">
          <span className="text-muted-foreground">{form.track_inventory ? "المخزون" : "بلا تتبع مخزون"}</span>
          <span className={`num font-semibold ${stock > 0 ? "text-emerald-600" : "text-destructive"}`}>
            {form.track_inventory ? `${stock} قطعة` : "متوفر"}
          </span>
        </div>

        {form.video_url ? <p className="text-[11px] text-primary">فيديو مرفق ✓</p> : null}
      </CardContent>
    </Card>
  );
}