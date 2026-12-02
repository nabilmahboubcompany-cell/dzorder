import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

// تخصيص بيانات القالب: اسم يميّز النسخ وملاحظة تشرح متى يُستعمل.
export default function TemplateEditDialog({ open, onOpenChange, template, saving, onSave }) {
  const [name, setName] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(template?.name || "");
    setNote(template?.note || "");
  }, [open, template?.id]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-w-md">
        <DialogHeader>
          <DialogTitle>تخصيص القالب</DialogTitle>
          <DialogDescription>اسم واضح يسهّل التمييز بين نسخ القالب، وملاحظة تشرح متى تستعمله.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="template-name" className="text-[12px]">
              اسم القالب
            </Label>
            <Input
              id="template-name"
              value={name}
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
              className="h-9 text-[13px]"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="template-note" className="text-[12px]">
              ملاحظة
            </Label>
            <Textarea
              id="template-note"
              value={note}
              rows={3}
              maxLength={120}
              onChange={(event) => setNote(event.target.value)}
              placeholder="مثال: نسخة تركّز على العرض المحدود"
              className="text-[13px]"
            />
          </div>
          <p className="num text-[11px] text-muted-foreground">
            عدد المقاطع: {template?.sections?.length || 0} — لتغيير الترتيب افتح المحرر.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" className="h-9 text-[12.5px]" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button
            className="h-9 gap-1.5 text-[12.5px]"
            disabled={saving || !name.trim()}
            onClick={() => onSave({ name: name.trim(), note: note.trim() })}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} حفظ التخصيص
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}