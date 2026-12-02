import { Link } from "@tanstack/react-router";
import { History, PauseCircle, PlayCircle, Trash2, UserCog } from "lucide-react";
import InviteLinkButton from "@/components/team/InviteLinkButton";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

const statusTone = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  invited: "bg-amber-50 text-amber-700 border-amber-200",
  suspended: "bg-slate-100 text-slate-600 border-slate-200",
};

const statusLabel = { active: "نشط", invited: "دعوة معلّقة", suspended: "موقوف" };

export default function MemberRow({ member, roles = [], departments = [], isOwner, busy, onRole, onDepartment, onToggle, onRemove, labels = {} }) {
  const tone = statusTone[member.status] || statusTone.invited;
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 border-navy-100 p-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
          {(member.full_name || member.email || "?").slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-navy-900">{member.full_name || member.email}</p>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] ${tone}`}>{statusLabel[member.status] || member.status}</span>
            {member.custom_permissions ? (
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] text-indigo-700">صلاحيات مخصّصة</span>
            ) : null}
          </div>
          <p className="truncate text-[11px] text-navy-400" dir="ltr">
            {member.email}
          </p>
          <p className="mt-1 text-[11px] font-medium text-brand-700">{member.department_label || "فريق تأكيد الطلبات"}</p>
          <p className="mt-1 flex flex-wrap gap-1">
            {member.permissions.slice(0, 4).map((key) => (
              <span key={key} className="rounded-full bg-navy-50 px-1.5 py-0.5 text-[10px] text-navy-500">
                {labels[key] || key}
              </span>
            ))}
            {member.permissions.length > 4 ? (
              <span className="text-[10px] text-navy-400">+{member.permissions.length - 4}</span>
            ) : null}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={member.department || "orders_confirmation"} onValueChange={(value) => onDepartment?.(member, value)} disabled={!isOwner || busy}>
          <SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>{departments.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={member.role} onValueChange={(value) => onRole(member, value)} disabled={!isOwner || busy}>
          <SelectTrigger className="h-8 w-36 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roles.map((role) => (
              <SelectItem key={role.value} value={role.value}>
                {role.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button asChild variant="ghost" size="icon" className="h-8 w-8 text-navy-500">
          <Link to="/team/$memberId" params={{ memberId: member.id }} aria-label="التفاصيل والسجل">
            <History className="h-4 w-4" />
          </Link>
        </Button>
        <Button asChild variant="ghost" size="icon" className="h-8 w-8 text-navy-500">
          <Link to="/team/$memberId" params={{ memberId: member.id }} aria-label="الصلاحيات">
            <UserCog className="h-4 w-4" />
          </Link>
        </Button>

        {isOwner ? (
          <>
            {member.status !== "active" ? <InviteLinkButton member={member} /> : null}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-navy-500"
              disabled={busy}
              onClick={() => onToggle(member)}
              aria-label={member.status === "suspended" ? "تفعيل" : "إيقاف"}
            >
              {member.status === "suspended" ? <PlayCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500" aria-label="إزالة">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>إزالة {member.full_name || member.email}؟</AlertDialogTitle>
                  <AlertDialogDescription>
                    سيفقد العضو الوصول إلى المتجر فوراً. تبقى سجلات نشاطه السابقة في السجل.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                  <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={() => onRemove(member)}>
                    إزالة
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        ) : null}
      </div>
    </Card>
  );
}