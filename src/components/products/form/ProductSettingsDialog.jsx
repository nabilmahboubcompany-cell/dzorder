import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

export default function ProductSettingsDialog({ open, onOpenChange, form, update }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>إعدادات المنتج</DialogTitle>
          <DialogDescription>إعدادات تشغيلية تُحفظ مع المنتج وتؤثر على المتجر والسلة.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {[
            {
              key: "follow_store_settings",
              label: "يتبع إعدادات المتجر",
              hint: "التوصيل والدفع والحدود تُؤخذ من إعدادات المتجر العامة.",
            },
            {
              key: "track_inventory",
              label: "تتبّع المخزون",
              hint: "عند الإيقاف يُعد المنتج متوفراً دائماً بلا حد للكمية.",
            },
            {
              key: "hide_when_out_of_stock",
              label: "إخفاء عند نفاد المخزون",
              hint: "يختفي المنتج من المتجر تلقائياً عندما يصبح الرصيد صفراً.",
            },
            {
              key: "is_featured",
              label: "منتج مميز",
              hint: "يظهر في مقدمة المتجر والأقسام المميزة.",
            },
          ].map((item) => (
            <div key={item.key} className="flex items-start justify-between gap-3 rounded-md border border-border px-3 py-2">
              <div className="min-w-0">
                <p className="text-[12.5px] font-medium text-foreground">{item.label}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{item.hint}</p>
              </div>
              <Switch
                checked={form[item.key] !== false}
                onCheckedChange={(value) => update(item.key, value)}
              />
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}