import { useState } from "react";
import { Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function VariantsBulkDialog({ open, onOpenChange, count, onApply }) {
  const [priceMode, setPriceMode] = useState("set");
  const [priceValue, setPriceValue] = useState("");
  const [stockMode, setStockMode] = useState("set");
  const [stockValue, setStockValue] = useState("");

  const apply = () => {
    onApply({
      price_mode: priceValue === "" ? null : priceMode,
      price_value: priceValue === "" ? null : Number(priceValue) || 0,
      stock_mode: stockValue === "" ? null : stockMode,
      stock_value: stockValue === "" ? null : Number(stockValue) || 0,
    });
    setPriceValue("");
    setStockValue("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[15px]">
            <Layers className="h-4 w-4 text-primary" /> تعديل جماعي لـ {count} تركيبة
          </DialogTitle>
          <DialogDescription className="text-[12px]">
            اترك الحقل فارغاً لتجاهل التعديل. النسبة تُحسب على سعر كل تركيبة أو السعر الأساسي.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-[12px]">السعر</Label>
            <div className="grid grid-cols-[1fr_1fr] gap-2">
              <Select value={priceMode} onValueChange={setPriceMode}>
                <SelectTrigger className="h-9 text-[12px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="set">تعيين سعر</SelectItem>
                  <SelectItem value="increase_percent">زيادة %</SelectItem>
                  <SelectItem value="decrease_percent">خصم %</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="number"
                min="0"
                value={priceValue}
                onChange={(event) => setPriceValue(event.target.value)}
                placeholder="القيمة"
                className="h-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px]">المخزون</Label>
            <div className="grid grid-cols-[1fr_1fr] gap-2">
              <Select value={stockMode} onValueChange={setStockMode}>
                <SelectTrigger className="h-9 text-[12px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="set">تعيين كمية</SelectItem>
                  <SelectItem value="add">إضافة كمية</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="number"
                min="0"
                value={stockValue}
                onChange={(event) => setStockValue(event.target.value)}
                placeholder="الكمية"
                className="h-9"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button type="button" onClick={apply} disabled={priceValue === "" && stockValue === ""}>
            تطبيق على الكل
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}