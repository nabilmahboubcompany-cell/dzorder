import { Link } from "@tanstack/react-router";
import { Copy, ExternalLink, ImageOff, Pencil, Plus, Trash2 } from "lucide-react";
import { formatMoney } from "@/lib/constants";
import { resolveLandingDesign } from "@/lib/landing-designs";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// بطاقة منتج مع صفحة هبوطه: معاينة، حالة النشر، وأدوات الرابط والتحرير.
export default function LandingPageCard({ item, busy, onToggle, onCopy, onDelete }) {
  const landing = item.landing;
  const design = landing ? resolveLandingDesign(landing.design) : null;

  return (
    <article className="dz-3d-card flex flex-col overflow-hidden rounded-lg border border-border bg-card">
      <div className="relative aspect-[16/10] overflow-hidden bg-paper-2">
        {item.image_url ? (
          <Image src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full place-items-center text-muted-foreground/40">
            <ImageOff className="h-6 w-6" strokeWidth={1.5} />
          </div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5">
          <span className="rounded-full bg-foreground/80 px-2 py-[3px] text-[10px] font-medium text-background backdrop-blur">
            {design?.label || "بدون صفحة"}
          </span>
          {landing ? (
            <span
              className={
                landing.is_published
                  ? "chip-success rounded-full px-2 py-[3px] text-[10px] font-semibold"
                  : "chip-neutral rounded-full px-2 py-[3px] text-[10px] font-semibold"
              }
            >
              {landing.is_published ? "منشورة" : "مسودة"}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 px-3.5 pt-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-[13.5px] font-semibold text-foreground">{item.name}</h3>
          <span className="num shrink-0 text-[12px] font-medium text-muted-foreground">{formatMoney(item.price)}</span>
        </div>
        <p className="truncate text-[11px] text-muted-foreground" dir="ltr">
          {landing ? `/offer/${landing.slug}` : "لم تُنشأ صفحة لهذا المنتج بعد"}
        </p>
        {landing && landing.count > 1 ? (
          <p className="text-[10.5px] text-muted-foreground">+{landing.count - 1} صفحة إضافية لنفس المنتج</p>
        ) : null}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border px-3 py-2">
        {landing ? (
          <label className="flex cursor-pointer items-center gap-2">
            <Switch checked={landing.is_published} disabled={busy} onCheckedChange={(value) => onToggle(item.id, value)} />
            <span className="text-[11px] font-medium text-muted-foreground">نشر</span>
          </label>
        ) : (
          <span className="text-[11px] text-muted-foreground">جاهزة للإنشاء</span>
        )}

        <div className="flex items-center gap-1">
          {landing ? (
            <>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                aria-label="نسخ الرابط"
                onClick={() => onCopy(landing.slug)}
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                asChild
                aria-label="معاينة"
              >
                <a href={`/offer/${landing.slug}`} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            </>
          ) : null}

          <Button asChild size="sm" className="h-8 gap-1.5 px-2.5 text-[11.5px]">
            <Link to="/landing/$productId" params={{ productId: item.id }}>
              {landing ? (
                <>
                  <Pencil className="h-3.5 w-3.5" /> تحرير
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" /> إنشاء
                </>
              )}
            </Link>
          </Button>

          {landing ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  aria-label="حذف صفحة الهبوط"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent dir="rtl">
                <AlertDialogHeader>
                  <AlertDialogTitle>حذف صفحة «{item.name}»؟</AlertDialogTitle>
                  <AlertDialogDescription>
                    سيُغلق رابط الصفحة نهائياً وتُحذف محتواها. المنتج يبقى كما هو.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="text-xs">إلغاء</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(item.id)}
                    className="gap-2 bg-destructive text-xs hover:bg-destructive/90"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> حذف نهائي
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </div>
      </div>
    </article>
  );
}