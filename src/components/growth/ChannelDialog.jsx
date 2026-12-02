import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createChannel } from "@/lib/growth-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const PROVIDERS = [
  { value: "shopify", label: "Shopify" },
  { value: "youcan", label: "YouCan" },
  { value: "ayor", label: "Ayor" },
  { value: "woocommerce", label: "WooCommerce" },
  { value: "sheets", label: "Google Sheets" },
  { value: "custom", label: "نظام آخر" },
];

export default function ChannelDialog({ open, onOpenChange, onCreated }) {
  const create = useServerFn(createChannel);
  const [provider, setProvider] = useState("shopify");
  const [label, setLabel] = useState("");

  const mutation = useMutation({
    mutationFn: (payload) => create({ data: payload }),
    onSuccess: (result) => {
      toast.success("تم ربط القناة، انسخ رابط الاستقبال الآن");
      setLabel("");
      onCreated?.(result);
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر ربط القناة"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (label.trim().length < 2) return toast.error("اكتب اسماً للقناة");
    mutation.mutate({ provider, label: label.trim() });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>ربط قناة بيع</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>المنصة</Label>
            <Select value={provider} onValueChange={setProvider}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PROVIDERS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="channel-label">اسم القناة</Label>
            <Input id="channel-label" value={label} onChange={(event) => setLabel(event.target.value)} placeholder="مثال: متجر فيسبوك" required />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} ربط
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}