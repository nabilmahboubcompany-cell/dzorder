import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveAutomationRule } from "@/lib/marketing-fns";
import { CHANNELS, PLACEHOLDERS, TRIGGERS, defaultBody } from "@/lib/marketing";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const blank = () => ({
  name: "",
  trigger: "order_created",
  delay_hours: 0,
  channel: "whatsapp",
  body: defaultBody(),
  is_active: true,
});

export default function RuleDialog({ open, onOpenChange, rule, onSaved }) {
  const [form, setForm] = useState(blank());
  const save = useServerFn(saveAutomationRule);
  const patch = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    if (!open) return;
    setForm(
      rule
        ? {
            name: rule.name,
            trigger: rule.trigger,
            delay_hours: rule.delay_hours || 0,
            channel: rule.channel,
            body: rule.body,
            is_active: rule.is_active,
          }
        : blank(),
    );
  }, [open, rule]);

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: rule?.id || null,
          name: form.name.trim(),
          trigger: form.trigger,
          delay_hours: Math.max(0, Math.min(720, Math.round(Number(form.delay_hours) || 0))),
          channel: form.channel,
          body: form.body.trim(),
          is_active: form.is_active,
        },
      }),
    onSuccess: () => {
      toast.success(rule ? "تم تحديث القاعدة" : "تمت إضافة القاعدة");
      onOpenChange(false);
      onSaved?.();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (form.name.trim().length < 2) return toast.error("اكتب اسماً للقاعدة");
    if (form.body.trim().length < 4) return toast.error("اكتب نص الرسالة");
    mutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{rule ? "تعديل قاعدة أتمتة" : "قاعدة أتمتة جديدة"}</DialogTitle>
          <DialogDescription>
            كل مرة يحدث المشغّل، تُضاف رسالة جاهزة لهذا الزبون في صندوق الإرسال.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rule-name">اسم القاعدة</Label>
            <Input
              id="rule-name"
              value={form.name}
              onChange={(event) => patch("name", event.target.value)}
              placeholder="رسالة شكر بعد التسليم"
              maxLength={80}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>المشغّل</Label>
              <Select value={form.trigger} onValueChange={(value) => patch("trigger", value)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TRIGGERS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>القناة</Label>
              <Select value={form.channel} onValueChange={(value) => patch("channel", value)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CHANNELS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="delay">التأخير بالساعات</Label>
            <Input
              id="delay"
              type="number"
              min={0}
              max={720}
              value={form.delay_hours}
              onChange={(event) => patch("delay_hours", event.target.value)}
              dir="ltr"
              className="max-w-[120px]"
            />
            <p className="text-[11px] text-muted-foreground">0 = تظهر في صندوق الإرسال فوراً.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rule-body">نص الرسالة</Label>
            <Textarea
              id="rule-body"
              value={form.body}
              onChange={(event) => patch("body", event.target.value)}
              rows={4}
              maxLength={900}
            />
            <div className="flex flex-wrap gap-1.5">
              {PLACEHOLDERS.map((token) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => patch("body", `${form.body}${token}`)}
                  className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted-foreground transition hover:border-primary hover:text-primary"
                  dir="ltr"
                >
                  {token}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-paper-2 px-3 py-2">
            <span className="text-sm">القاعدة مفعّلة</span>
            <Switch checked={form.is_active} onCheckedChange={(value) => patch("is_active", value)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" className="gap-2" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              حفظ
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}