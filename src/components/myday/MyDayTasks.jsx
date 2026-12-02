import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CalendarDays, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { deleteTask, saveTask, updateTaskStatus } from "@/lib/task-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const PRIORITIES = [
  { value: "low", label: "منخفضة", tone: "text-muted-foreground" },
  { value: "normal", label: "عادية", tone: "text-blue-600" },
  { value: "high", label: "عالية", tone: "text-amber-600" },
  { value: "urgent", label: "عاجلة", tone: "text-destructive" },
];

const priorityOf = (value) => PRIORITIES.find((item) => item.value === value) || PRIORITIES[1];

function TaskRow({ task, today, onDone, onDelete, busy }) {
  const priority = priorityOf(task.priority);
  const late = task.due_date && task.due_date.slice(0, 10) < today;
  return (
    <li className="flex items-start gap-2.5 px-3 py-2">
      <button
        type="button"
        onClick={() => onDone(task)}
        disabled={busy}
        aria-label="إكمال المهمة"
        className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border border-line-strong text-transparent transition-colors hover:border-primary hover:text-primary"
      >
        <Check className="h-3 w-3" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-medium text-foreground">{task.title}</p>
        <p className="flex flex-wrap items-center gap-x-2 text-[10.5px]">
          <span className={priority.tone}>{priority.label}</span>
          {task.due_date ? <span className={late ? "text-destructive" : "text-muted-foreground"}>{task.due_date.slice(0, 10)}</span> : null}
          {task.assigned_to_name ? <span className="text-muted-foreground">{task.assigned_to_name}</span> : null}
        </p>
      </div>
      <Button type="button" variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => onDelete(task)} aria-label="حذف">
        <Trash2 className="h-3 w-3" />
      </Button>
    </li>
  );
}

export default function MyDayTasks({ myTasks, teamTasks, members, today, onChanged }) {
  const queryClient = useQueryClient();
  const create = useServerFn(saveTask);
  const setStatus = useServerFn(updateTaskStatus);
  const remove = useServerFn(deleteTask);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: "", due_date: today, priority: "normal", assigned_to_id: "", description: "" });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["my-day"] });
    onChanged?.();
  };

  const submit = async () => {
    if (!form.title.trim()) {
      toast.error("عنوان المهمة مطلوب");
      return;
    }
    setBusy(true);
    try {
      const member = members.find((item) => item.id === form.assigned_to_id);
      await create({ data: { ...form, assigned_to_name: member?.name || "" } });
      await refresh();
      setForm({ title: "", due_date: today, priority: "normal", assigned_to_id: "", description: "" });
      setOpen(false);
      toast.success("تمت إضافة المهمة");
    } catch (error) {
      toast.error(error?.message || "تعذر إضافة المهمة");
    } finally {
      setBusy(false);
    }
  };

  const complete = async (task) => {
    try {
      await setStatus({ data: { task_id: task.id, status: "done" } });
      await refresh();
    } catch (error) {
      toast.error(error?.message || "تعذر تحديث المهمة");
    }
  };

  const removeTask = async (task) => {
    try {
      await remove({ data: { task_id: task.id } });
      await refresh();
      toast.success("تم حذف المهمة");
    } catch (error) {
      toast.error(error?.message || "تعذر حذف المهمة");
    }
  };

  const late = myTasks.filter((task) => task.due_date && task.due_date.slice(0, 10) < today);
  const dueToday = myTasks.filter((task) => task.due_date?.slice(0, 10) === today);
  const upcoming = myTasks.filter((task) => !task.due_date || task.due_date.slice(0, 10) > today);
  const others = teamTasks.filter((task) => !myTasks.some((mine) => mine.id === task.id));

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="flex items-center gap-2 text-[15px]"><CalendarDays className="h-4 w-4 text-primary" /> مهامي</CardTitle>
        <Button size="sm" className="h-7 gap-1 text-[11px]" onClick={() => setOpen(true)}>
          <Plus className="h-3 w-3" /> مهمة
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        {myTasks.length === 0 ? (
          <p className="px-4 py-8 text-center text-[12px] text-muted-foreground">لا مهام مفتوحة. أضف مهمة أو انتظر إسناداً من الفريق.</p>
        ) : (
          <div className="divide-y divide-border">
            {late.length ? <Group label="متأخرة" tone="text-destructive" tasks={late} today={today} onDone={complete} onDelete={removeTask} /> : null}
            {dueToday.length ? <Group label="اليوم" tone="text-foreground" tasks={dueToday} today={today} onDone={complete} onDelete={removeTask} /> : null}
            {upcoming.length ? <Group label="قادمة" tone="text-muted-foreground" tasks={upcoming} today={today} onDone={complete} onDelete={removeTask} /> : null}
          </div>
        )}

        {others.length ? (
          <div className="border-t border-border">
            <p className="px-3 pt-2 text-[11px] font-semibold text-muted-foreground">مهام الفريق</p>
            <ul className="divide-y divide-border">
              {others.slice(0, 6).map((task) => (
                <TaskRow key={task.id} task={task} today={today} onDone={complete} onDelete={removeTask} busy={busy} />
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="text-base">مهمة جديدة</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-[12px]">العنوان</Label>
              <Input value={form.title} onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))} placeholder="متابعة طلب DZ2511-1042" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-[11.5px]">تاريخ الاستحقاق</Label>
                <Input type="date" value={form.due_date} onChange={(event) => setForm((prev) => ({ ...prev, due_date: event.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-[11.5px]">الأولوية</Label>
                <Select value={form.priority} onValueChange={(value) => setForm((prev) => ({ ...prev, priority: value }))}>
                  <SelectTrigger className="h-9 text-[12px]"><SelectValue /></SelectTrigger>
                  <SelectContent>{PRIORITIES.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-[11.5px]">إسناد إلى</Label>
              <Select value={form.assigned_to_id || "me"} onValueChange={(value) => setForm((prev) => ({ ...prev, assigned_to_id: value === "me" ? "" : value }))}>
                <SelectTrigger className="h-9 text-[12px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="me">أنا</SelectItem>
                  {members.map((member) => <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11.5px]">ملاحظات</Label>
              <Textarea rows={2} value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button onClick={submit} disabled={busy} className="gap-2">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} إضافة</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function Group({ label, tone, tasks, today, onDone, onDelete }) {
  return (
    <div>
      <p className={`px-3 pt-2 text-[11px] font-semibold ${tone}`}>{label} ({tasks.length})</p>
      <ul className="divide-y divide-border">
        {tasks.map((task) => <TaskRow key={task.id} task={task} today={today} onDone={onDone} onDelete={onDelete} />)}
      </ul>
    </div>
  );
}