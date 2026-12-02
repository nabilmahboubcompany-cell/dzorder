import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, Link2, Loader2, RefreshCw } from "lucide-react";
import { createInviteLink, revokeInviteLink } from "@/lib/team-invite-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export default function InviteLinkButton({ member }) {
  const generate = useServerFn(createInviteLink);
  const revoke = useServerFn(revokeInviteLink);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");

  const create = async () => {
    setBusy(true);
    try {
      const result = await generate({ data: { member_id: member.id } });
      setLink(`${window.location.origin}${result.path}`);
    } catch (error) {
      toast.error(error?.message || "تعذر إنشاء رابط الدعوة");
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (open && !link) create();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("تم نسخ الرابط");
    } catch {
      toast.error("انسخ الرابط يدوياً");
    }
  };

  const cancelLink = async () => {
    try {
      await revoke({ data: { member_id: member.id } });
      setLink("");
      toast.success("تم إلغاء الرابط");
    } catch (error) {
      toast.error(error?.message || "تعذر إلغاء الرابط");
    }
  };

  return (
    <>
      <Button variant="ghost" size="icon" className="h-8 w-8 text-navy-500" onClick={() => setOpen(true)} aria-label="رابط الدعوة">
        <Link2 className="h-4 w-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">رابط دعوة {member.full_name || member.email}</DialogTitle>
            <DialogDescription className="text-[12px]">
              يُقبل الرابط من الحساب المسجّل بنفس البريد فقط، وينتهي بعد 7 أيام أو بعد أول استخدام.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Input dir="ltr" readOnly value={busy ? "جارٍ الإنشاء…" : link} className="text-[11.5px]" />
            <div className="flex gap-2">
              <Button type="button" className="h-9 flex-1 gap-1.5" onClick={copy} disabled={!link || busy}>
                <Copy className="h-3.5 w-3.5" /> نسخ الرابط
              </Button>
              <Button type="button" variant="outline" className="h-9 gap-1.5" onClick={create} disabled={busy}>
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} تجديد
              </Button>
            </div>
          </div>
          <DialogFooter className="sm:justify-between">
            <Button type="button" variant="ghost" className="text-[12px] text-destructive" onClick={cancelLink} disabled={!link}>
              إلغاء الرابط
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>إغلاق</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}