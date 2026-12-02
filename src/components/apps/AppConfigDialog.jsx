import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeftRight, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { saveAppConnection } from "@/lib/apps-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function AppConfigDialog({ app, open, onOpenChange, onSaved }) {
  const saveConnection = useServerFn(saveAppConnection);
  const [enabled, setEnabled] = useState(false);
  const [config, setConfig] = useState({ api_url: "", api_key: "", api_secret: "" });

  useEffect(() => {
    if (!open || !app) return;
    setEnabled(app.status === "enabled");
    setConfig({ api_url: app.config?.api_url || "", api_key: "", api_secret: "" });
  }, [open, app]);

  const mutation = useMutation({
    mutationFn: () => saveConnection({ data: { app_key: app.key, enabled, config } }),
    onSuccess: () => {
      toast.success(enabled ? "تم تفعيل التطبيق" : "تم حفظ الإعدادات");
      onOpenChange(false);
      onSaved?.();
    },
    onError: (error) => toast.error(error?.message || "تعذّر الحفظ"),
  });

  if (!app) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader><DialogTitle>{app.name} — الصلاحيات والإعداد</DialogTitle></DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-border bg-paper-2/40 p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" /> سيقرأ
              </p>
              <ul className="mt-2 space-y-1 text-[11.5px] text-muted-foreground">
                {app.reads.map((item) => <li key={item}>• {item}</li>)}
              </ul>
            </div>
            <div className="rounded-md border border-border bg-paper-2/40 p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold">
                <ArrowLeftRight className="h-3.5 w-3.5" /> سيكتب
              </p>
              <ul className="mt-2 space-y-1 text-[11.5px] text-muted-foreground">
                {app.writes.map((item) => <li key={item}>• {item}</li>)}
              </ul>
            </div>
          </div>

          <p className="text-[11.5px] leading-relaxed text-muted-foreground">{app.description}</p>

          {app.fields.map((field) => (
            <div key={field.key}>
              <Label className="text-[12px]">{field.label}</Label>
              <Input
                dir="ltr"
                type={field.secret ? "password" : "text"}
                value={config[field.key] || ""}
                onChange={(event) => setConfig({ ...config, [field.key]: event.target.value })}
                placeholder={field.placeholder || (field.secret && app.config?.has_key ? "محفوظ — اتركه فارغاً للإبقاء" : "")}
                className="mt-1 h-9 font-mono text-[11.5px]"
              />
            </div>
          ))}

          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2.5">
            <div>
              <p className="text-[12px] font-semibold">تفعيل التطبيق</p>
              <p className="text-[11px] text-muted-foreground">المزامنة تعمل فقط عندما يكون التطبيق مفعّلاً.</p>
            </div>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </div>

          <Button className="w-full gap-2" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            حفظ الإعداد
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}