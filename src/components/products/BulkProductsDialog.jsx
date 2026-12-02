import { useState } from "react";
import { Loader2, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const ACTIONS = [
  { value: "set_active", label: "تغيير حالة النشر" },
  { value: "set_price", label: "تعديل السعر" },
  { value: "add_tags", label: "إضافة وسوم" },
  { value: "remove_tags", label: "إزالة وسوم" },
  { value: "set_category", label: "نقل إلى فئة" },
];

export default function BulkProductsDialog({ open, onOpenChange, count, categories, onSubmit, busy }) {
  const [action, setAction] = useState("set_active");
  const [isActive, setIsActive] = useState(true);
  const [priceMode, setPriceMode] = useState("set");
  const [priceValue, setPriceValue] = useState("");
  const [tags, setTags] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const submit = () => {
    const payload = { action };
    if (action === "set_active") payload.is_active = isActive;
    if (action === "set_price") {
      payload.price_mode = priceMode;
      payload.price_value = Number(priceValue) || 0;
    }
    if (action === "add_tags" || action === "remove_tags") {
      payload.tags = tags.split(/[,،]/).map((tag) => tag.trim()).filter(Boolean);
    }
    if (action === "set_category") payload.category_id = categoryId;
    onSubmit(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <SlidersHorizontal className="h-4 w-4 text-primary" /> إجراء جماعي على {count} منتج
          </DialogTitle>
          <DialogDescription className="text-[12px]">يُطبَّق على كل المنتجات المحددة فقط.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-[12px]">الإجراء</Label>
            <Select value={action} onValueChange={setAction}>
              <SelectTrigger className="h-9 text-[12px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {ACTIONS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {action === "set_active" ? (
            <label className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-[12px]">
              <span>منشور في المتجر</span>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </label>
          ) : null}

          {action === "set_price" ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-[11.5px]">طريقة التعديل</Label>
                <Select value={priceMode} onValueChange={setPriceMode}>
                  <SelectTrigger className="h-9 text-[12px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="set">سعر ثابت</SelectItem>
                    <SelectItem value="increase_percent">زيادة %</SelectItem>
                    <SelectItem value="decrease_percent">خصم %</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[11.5px]">القيمة</Label>
                <Input type="number" min="0" className="h-9" value={priceValue} onChange={(event) => setPriceValue(event.target.value)} />
              </div>
            </div>
          ) : null}

          {action === "add_tags" || action === "remove_tags" ? (
            <div className="space-y-1">
              <Label className="text-[11.5px]">الوسوم (افصل بفاصلة)</Label>
              <Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="تخفيضات, صيف" />
            </div>
          ) : null}

          {action === "set_category" ? (
            <div className="space-y-1">
              <Label className="text-[11.5px]">الفئة</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="h-9 text-[12px]"><SelectValue placeholder="اختر فئة" /></SelectTrigger>
                <SelectContent>
                  {categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={submit} disabled={busy} className="gap-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} تطبيق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}