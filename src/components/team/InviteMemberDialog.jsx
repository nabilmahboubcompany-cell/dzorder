import { useMemo, useState } from "react";
import { Loader2, MailPlus } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { inviteTeamMember } from "@/lib/team-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PermissionPicker from "@/components/team/PermissionPicker";

export default function InviteMemberDialog({ roles = [], departments = [], assignable = [], labels = {}, onDone }) {
  const invite = useServerFn(inviteTeamMember);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("order_operator");
  const [department, setDepartment] = useState("orders_confirmation");
  const [permissions, setPermissions] = useState(null);
  const [busy, setBusy] = useState(false);

  const roleDefaults = useMemo(() => roles.find((item) => item.value === role)?.permissions ?? [], [role, roles]);

  const submit = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return toast.error("أدخل بريداً إلكترونياً صالحاً");
    setBusy(true);
    try {
      const result = await invite({ data: { email: email.trim(), full_name: fullName.trim(), role, department, permissions: permissions ?? roleDefaults, permissions_customized: permissions !== null } });
      if (result.invite_sent) {
        toast.success("تم إرسال دعوة بالبريد وإضافة العضو");
      } else {
        toast.warning(result.invite_error || "أُضيف العضو، لكن تعذّر إرسال بريد الدعوة");
      }
      setOpen(false);
      setEmail("");
      setFullName("");
      setRole("order_operator");
      setDepartment("orders_confirmation");
      setPermissions(null);
      onDone?.();
    } catch (error) {
      toast.error(error?.message || "تعذّر إضافة العضو");
    } finally {
      setBusy(false);
    }
  };

  const selectRole = (value) => {
    setRole(value);
    setPermissions(null);
  };

  return (
    <Dialog open={open} onOpenChange={(value) => { setOpen(value); if (value) setPermissions(null); }}>
      <DialogTrigger asChild>
        <Button className="gap-2 bg-brand-600 hover:bg-brand-700">
          <MailPlus className="h-4 w-4" /> دعوة عضو
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>دعوة عضو إلى الفريق</DialogTitle>
          <DialogDescription>
            تُرسل الدعوة من المنصة إلى البريد الإلكتروني. يصل العضو إلى متجرك فقط بالصلاحيات المحددة.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>البريد الإلكتروني</Label>
              <Input
                className="mt-1"
                dir="ltr"
                type="email"
                value={email}
                placeholder="employee@example.com"
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div>
              <Label>الاسم (اختياري)</Label>
              <Input className="mt-1" value={fullName} maxLength={80} onChange={(event) => setFullName(event.target.value)} />
            </div>
          </div>
          <div>
            <Label>القسم / الفريق</Label>
            <Select value={department} onValueChange={setDepartment}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {departments.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="mt-1 text-[11px] text-navy-400">مثلاً: فريق تأكيد الطلبات أو فريق متابعة الشحنات.</p>
          </div>
          <div>
            <Label>الدور الوظيفي</Label>
            <Select value={role} onValueChange={selectRole}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {roles.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-1 text-[11px] text-navy-400">{roles.find((item) => item.value === role)?.description}</p>
          </div>
          <div>
            <Label>الصلاحيات</Label>
            <p className="mb-1.5 mt-0.5 text-[11px] text-navy-400">
              تُحدّد حسب الدور ويمكن تخصيصها. إدارة الفريق وهوية المتجر تبقيان للمالك، ويمكن للمالك منح صلاحيات مالية محددة عند الحاجة.
            </p>
            <PermissionPicker assignable={assignable} labels={labels} value={permissions ?? roleDefaults} onChange={setPermissions} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>
            إلغاء
          </Button>
          <Button className="gap-2 bg-brand-600 hover:bg-brand-700" onClick={submit} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            إرسال الدعوة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}