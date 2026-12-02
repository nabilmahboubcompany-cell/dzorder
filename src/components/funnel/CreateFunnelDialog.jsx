import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { saveFunnel } from "@/lib/funnel-fns";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// مسار جديد يبدأ بثلاث خطوات جاهزة: هبوط ← إتمام الطلب ← شكراً.
export default function CreateFunnelDialog({ open, onOpenChange }) {
  const navigate = useNavigate();
  const create = useServerFn(saveFunnel);
  const [name, setName] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      create({
        data: {
          name: name.trim(),
          steps: [
            { type: "landing", label: "صفحة الهبوط", cta_text: "اطلب الآن" },
            { type: "checkout", label: "إتمام الطلب" },
            { type: "thankyou", label: "شكراً" },
          ],
        },
      }),
    onSuccess: (result) => {
      toast.success("تم إنشاء المسار");
      onOpenChange(false);
      setName("");
      navigate({ to: "/funnels/$funnelId", params: { funnelId: result.id } });
    },
    onError: (error) => toast.error(error?.message || "تعذر إنشاء المسار"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>مسار تحويل جديد</DialogTitle>
          <DialogDescription>
            يبدأ بثلاث خطوات جاهزة، ثم تضيف العرض الإضافي أو تعدّل الترتيب.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="funnel-name">اسم المسار</Label>
          <Input
            id="funnel-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="مثال: عرض العباية الصيفية"
            maxLength={80}
          />
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button
            disabled={name.trim().length < 2 || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            إنشاء المسار
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}