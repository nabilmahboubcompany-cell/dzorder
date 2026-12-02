import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { createCampaign, previewAudience } from "@/lib/marketing-fns";
import { AUDIENCES, CHANNELS, PLACEHOLDERS, defaultBody } from "@/lib/marketing";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const EMPTY = { name: "", channel: "whatsapp", audience: "all", wilaya_code: "", message_body: defaultBody() };

export default function CampaignDialog({ open, onOpenChange, onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const preview = useServerFn(previewAudience);
  const create = useServerFn(createCampaign);
  const patch = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    if (open) setForm(EMPTY);
  }, [open]);

  const ready = form.audience !== "wilaya" || form.wilaya_code.trim().length >= 1;

  const { data: audience, isFetching } = useQuery({
    queryKey: ["audience-preview", form.audience, form.wilaya_code],
    queryFn: () => preview({ data: { audience: form.audience, wilaya_code: form.wilaya_code || null } }),
    enabled: open && ready,
  });

  const mutation = useMutation({
    mutationFn: () =>
      create({
        data: {
          name: form.name.trim(),
          channel: form.channel,
          audience: form.audience,
          wilaya_code: form.audience === "wilaya" ? form.wilaya_code.trim() : null,
          message_body: form.message_body.trim(),
        },
      }),
    onSuccess: (result) => {
      toast.success(`تم إنشاء الحملة — ${result.count} زبون في صندوق الإرسال`);
      onOpenChange(false);
      onCreated?.();
    },
    onError: (error) => toast.error(error?.message || "تعذر إنشاء الحملة"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (form.name.trim().length < 2) return toast.error("اكتب اسماً للحملة");
    if (form.message_body.trim().length < 4) return toast.error("اكتب نص الرسالة");
    mutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>حملة رسائل جديدة</DialogTitle>
          <DialogDescription>
            اختر الشريحة، اكتب الرسالة، وسيولّد النظام رسالة جاهزة لكل زبون في صندوق الإرسال.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="campaign-name">اسم الحملة</Label>
            <Input
              id="campaign-name"
              value={form.name}
              onChange={(event) => patch("name", event.target.value)}
              placeholder="عرض الجمعة البيضاء"
              maxLength={80}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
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
            <div className="space-y-1.5">
              <Label>الشريحة</Label>
              <Select value={form.audience} onValueChange={(value) => patch("audience", value)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AUDIENCES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {form.audience === "wilaya" ? (
            <div className="space-y-1.5">
              <Label htmlFor="wilaya">رمز الولاية</Label>
              <Input
                id="wilaya"
                value={form.wilaya_code}
                onChange={(event) => patch("wilaya_code", event.target.value)}
                placeholder="16"
                dir="ltr"
                className="max-w-[120px]"
                maxLength={3}
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="campaign-body">نص الرسالة</Label>
              <span className="text-[11px] text-muted-foreground">{form.message_body.length}/900</span>
            </div>
            <Textarea
              id="campaign-body"
              value={form.message_body}
              onChange={(event) => patch("message_body", event.target.value)}
              rows={5}
              maxLength={900}
            />
            <div className="flex flex-wrap gap-1.5">
              {PLACEHOLDERS.map((token) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => patch("message_body", `${form.message_body}${token}`)}
                  className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted-foreground transition hover:border-primary hover:text-primary"
                  dir="ltr"
                >
                  {token}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-paper-2 px-3 py-2 text-sm">
            {isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            ) : (
              <Users className="h-4 w-4 text-primary" />
            )}
            <span className="text-muted-foreground">
              {ready
                ? `${audience?.count ?? 0} زبون في هذه الشريحة`
                : "حدد رمز الولاية لعرض العدد"}
            </span>
            {audience?.sample?.length ? (
              <span className="truncate text-xs text-muted-foreground">
                · {audience.sample.map((row) => row.name || row.phone).join("، ")}
              </span>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" className="gap-2" disabled={mutation.isPending || !ready}>
              {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              إنشاء الحملة
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}