import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Clock, Plus, Trash2 } from "lucide-react";
import { deleteShift, saveShift } from "@/lib/task-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const DAY_LABEL = (date) => {
  try {
    return new Date(`${date}T12:00:00`).toLocaleDateString("ar-DZ", { weekday: "short", day: "2-digit", month: "2-digit" });
  } catch {
    return date;
  }
};

export default function MyDayShifts({ today, myShift, shifts, members }) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveShift);
  const remove = useServerFn(deleteShift);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ member_id: "", date: today, start_time: "09:00", end_time: "17:00", note: "" });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["my-day"] });
  };

  const submit = async () => {
    if (!form.member_id) {
      toast.error("اختر عضواً للوردية");
      return;
    }
    try {
      const member = members.find((item) => item.id === form.member_id);
      await save({ data: { ...form, member_name: member?.name || "" } });
      await refresh();
      setOpen(false);
      toast.success("تمت إضافة الوردية");
    } catch (error) {
      toast.error(error?.message || "تعذر حفظ الوردية");
    }
  };

  const removeShift = async (shift) => {
    try {
      await remove({ data: { shift_id: shift.id } });
      await refresh();
    } catch (error) {
      toast.error(error?.message || "تعذر حذف الوردية");
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="flex items-center gap-2 text-[15px]"><Clock className="h-4 w-4 text-primary" /> الورديات</CardTitle>
        <Button size="sm" variant="outline" className="h-7 gap-1 text-[11px]" onClick={() => setOpen(true)}>
          <Plus className="h-3 w-3" /> وردية
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-lg border border-border bg-paper-2 p-3">
          <p className="text-[11px] text-muted-foreground">ورديتي اليوم</p>
          {myShift ? (
            <p className="num mt-1 text-[14px] font-semibold text-foreground">{myShift.start_time} — {myShift.end_time}</p>
          ) : (
            <p className="mt-1 text-[12px] text-muted-foreground">لا وردية مسجّلة لك اليوم.</p>
          )}
        </div>

        {shifts.length === 0 ? (
          <p className="text-[11.5px] text-muted-foreground">لا ورديات مجدولة هذا الأسبوع.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {shifts.map((shift) => (
              <li key={shift.id} className="flex items-center gap-2 px-2.5 py-1.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11.5px] font-medium text-foreground">{shift.member_name || "عضو"}</p>
                  <p className="num text-[10.5px] text-muted-foreground">{DAY_LABEL(shift.date)} · {shift.start_time}—{shift.end_time}</p>
                </div>
                <Button type="button" variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => removeShift(shift)} aria-label="حذف الوردية">
                  <Trash2 className="h-3 w-3" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="text-base">وردية جديدة</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-[11.5px]">العضو</Label>
              <Select value={form.member_id} onValueChange={(value) => setForm((prev) => ({ ...prev, member_id: value }))}>
                <SelectTrigger className="h-9 text-[12px]"><SelectValue placeholder="اختر عضواً" /></SelectTrigger>
                <SelectContent>{members.map((member) => <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11.5px]">التاريخ</Label>
              <Input type="date" value={form.date} onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-[11.5px]">من</Label>
                <Input type="time" value={form.start_time} onChange={(event) => setForm((prev) => ({ ...prev, start_time: event.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-[11.5px]">إلى</Label>
                <Input type="time" value={form.end_time} onChange={(event) => setForm((prev) => ({ ...prev, end_time: event.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-[11.5px]">ملاحظة</Label>
              <Input value={form.note} onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))} placeholder="تغطية الطلبات المسائية" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button onClick={submit}>حفظ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}