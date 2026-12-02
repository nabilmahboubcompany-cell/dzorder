import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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

// Publishing, search preview and the delete action of one landing page.
export default function LandingSettingsPanel({ form, update, onDelete, deleting }) {
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-navy-100 bg-white p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-navy-800">الصفحة منشورة</p>
            <p className="mt-0.5 text-[11px] text-navy-500">
              {form.is_published ? "الزوار يمكنهم فتح الرابط والطلب." : "الرابط يعرض «الصفحة غير متوفرة»."}
            </p>
          </div>
          <Switch checked={form.is_published} onCheckedChange={(value) => update("is_published", value)} />
        </div>
      </div>

      <div className="rounded-xl border border-navy-100 bg-white p-3">
        <p className="text-xs font-semibold text-navy-800">ظهور الصفحة في جوجل</p>
        <div className="mt-2 space-y-2">
          <div>
            <Label className="text-[11px] text-navy-600">عنوان الصفحة</Label>
            <Input
              value={form.seo_title}
              maxLength={70}
              placeholder="اتركه فارغاً لاستخدام عنوان العرض"
              onChange={(event) => update("seo_title", event.target.value)}
              className="mt-1 h-9 text-[12px]"
            />
          </div>
          <div>
            <Label className="text-[11px] text-navy-600">الوصف المختصر</Label>
            <Textarea
              value={form.seo_description}
              maxLength={180}
              rows={2}
              placeholder="سطر أو سطران يظهران تحت العنوان في نتائج البحث"
              onChange={(event) => update("seo_description", event.target.value)}
              className="mt-1 text-[12px]"
            />
          </div>
        </div>
      </div>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="outline"
            className="w-full gap-2 border-red-200 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="h-3.5 w-3.5" /> حذف صفحة الهبوط
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف صفحة الهبوط؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيُغلق رابط الصفحة نهائياً وتُحذف محتواها. المنتج نفسه لا يُحذف، ويمكنك إنشاء صفحة جديدة له لاحقاً.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={onDelete}
              disabled={deleting}
              className="gap-2 bg-red-600 text-xs hover:bg-red-700"
            >
              {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              حذف نهائي
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}