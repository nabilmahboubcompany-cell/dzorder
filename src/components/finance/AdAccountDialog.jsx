import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { saveAdAccount } from "@/lib/ad-account-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const empty = () => ({
  platform: "meta",
  account_id: "",
  account_name: "",
  currency: "DZD",
  access_token: "",
  pixel_id: "",
  capi_token: "",
  capi_enabled: false,
  spend_sync_enabled: true,
});

export default function AdAccountDialog({ open, onOpenChange, account, onSaved }) {
  const save = useServerFn(saveAdAccount);
  const [form, setForm] = useState(empty());

  useEffect(() => {
    if (!open) return;
    setForm(
      account
        ? {
            platform: account.platform || "meta",
            account_id: account.account_id || "",
            account_name: account.account_name || "",
            currency: account.currency || "DZD",
            access_token: "",
            pixel_id: account.pixel_id || "",
            capi_token: "",
            capi_enabled: account.capi_enabled === true,
            spend_sync_enabled: account.spend_sync_enabled !== false,
          }
        : empty(),
    );
  }, [open, account]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: () => {
      toast.success(account ? "تم تحديث الحساب" : "تم ربط الحساب");
      onSaved?.();
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.account_id.trim()) return toast.error("أدخل معرّف الحساب الإعلاني");
    if (!account && !form.access_token.trim()) return toast.error("أدخل توكن الوصول");
    mutation.mutate({
      id: account?.id || null,
      platform: form.platform,
      account_id: form.account_id.trim(),
      account_name: form.account_name,
      currency: form.currency,
      access_token: form.access_token.trim() || null,
      pixel_id: form.pixel_id.trim() || null,
      capi_token: form.capi_token.trim() || null,
      capi_enabled: form.capi_enabled,
      spend_sync_enabled: form.spend_sync_enabled,
    });
  };

  const isMeta = form.platform === "meta";
  const isTikTok = form.platform === "tiktok";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{account ? "تعديل حساب إعلاني" : "ربط حساب إعلاني"}</DialogTitle>
          <DialogDescription>
            التوكن يُخزَّن مشفّراً على الخادم ولا يظهر في الواجهة بعد الحفظ. Meta: توكن نظام من Business Manager.
            TikTok: توكن من TikTok for Business.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>المنصة</Label>
              <Select value={form.platform} onValueChange={(value) => setForm({ ...form, platform: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="meta">Meta</SelectItem>
                  <SelectItem value="tiktok">TikTok</SelectItem>
                  <SelectItem value="google">Google (CAPI فقط)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="aa-account">معرّف الحساب</Label>
              <Input
                id="aa-account"
                value={form.account_id}
                onChange={(e) => setForm({ ...form, account_id: e.target.value })}
                placeholder={isMeta ? "act_1234567890" : "1234567890"}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="aa-name">اسم الحساب</Label>
              <Input id="aa-name" value={form.account_name} onChange={(e) => setForm({ ...form, account_name: e.target.value })} />
            </div>
            <div>
              <Label>عملة الحساب</Label>
              <Select value={form.currency} onValueChange={(value) => setForm({ ...form, currency: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DZD">DZD</SelectItem>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                  <SelectItem value="GBP">GBP</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="aa-token">توكن الوصول {account ? "(اتركه فارغاً للإبقاء على الحالي)" : ""}</Label>
            <Input id="aa-token" type="password" value={form.access_token} onChange={(e) => setForm({ ...form, access_token: e.target.value })} autoComplete="off" />
          </div>

          <div className="rounded-md border border-border bg-paper-2/60 p-3">
            <label className="flex items-center gap-2 text-[12.5px] font-medium text-foreground">
              <input
                type="checkbox"
                checked={form.capi_enabled}
                onChange={(e) => setForm({ ...form, capi_enabled: e.target.checked })}
                className="h-4 w-4 rounded border-input"
              />
              إرسال حدث الشراء عند التأكيد (Conversions API)
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="aa-pixel">{isMeta ? "Pixel ID" : isTikTok ? "Pixel ID" : "Measurement ID"}</Label>
                <Input id="aa-pixel" value={form.pixel_id} onChange={(e) => setForm({ ...form, pixel_id: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="aa-capi">توكن CAPI {isTikTok ? "/ Access Token" : isMeta ? "(اختياري)" : "/ API Secret"}</Label>
                <Input id="aa-capi" type="password" value={form.capi_token} onChange={(e) => setForm({ ...form, capi_token: e.target.value })} autoComplete="off" />
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-[12.5px] text-foreground">
            <input
              type="checkbox"
              checked={form.spend_sync_enabled}
              onChange={(e) => setForm({ ...form, spend_sync_enabled: e.target.checked })}
              className="h-4 w-4 rounded border-input"
            />
            مزامنة الإنفاق والحملات
          </label>

          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "جارٍ الحفظ…" : "حفظ الربط"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}