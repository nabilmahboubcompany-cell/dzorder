import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Activity, AlertTriangle, ClipboardList, Loader2, Truck } from "lucide-react";
import { getMyDay } from "@/lib/task-fns";
import { PageHeader, StatCard, Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import MyDayTasks from "@/components/myday/MyDayTasks";
import MyDayShifts from "@/components/myday/MyDayShifts";

export const Route = createFileRoute("/_authed/_app/my-day")({
  component: MyDayPage,
});

function MyDayPage() {
  const fetchDay = useServerFn(getMyDay);
  const { data, isLoading } = useQuery({ queryKey: ["my-day"], queryFn: () => fetchDay() });

  if (isLoading || !data) {
    return <div className="grid place-items-center py-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  return (
    <div>
      <PageHeader
        title="عملي اليوم"
        description={`${data.today} · دورك: ${data.role_label}`}
        action={
          <div className="flex gap-2">
            <Button asChild variant="outline" className="h-9 gap-1.5 text-[12px]">
              <Link to="/orders/confirm"><ClipboardList className="h-3.5 w-3.5" /> تأكيد الطلبات</Link>
            </Button>
            <Button asChild variant="outline" className="h-9 gap-1.5 text-[12px]">
              <Link to="/delivery"><Truck className="h-3.5 w-3.5" /> التوصيل</Link>
            </Button>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="مهامي المفتوحة" value={data.my_tasks.length} icon={ClipboardList} hint={`${data.due_today.length} مستحقة اليوم`} />
        <StatCard label="متأخرة" value={data.overdue.length} icon={AlertTriangle} hint="تحتاج متابعة فورية" />
        <StatCard label="بانتظار التأكيد" value={data.pending.to_confirm} icon={ClipboardList} hint="طلبات جديدة" />
        <StatCard label="شحنات في الطريق" value={data.pending.shipped} icon={Truck} hint="مُسلّمة للشركة" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <MyDayTasks
          myTasks={data.my_tasks}
          teamTasks={data.tasks_today}
          members={data.members}
          today={data.today}
        />

        <div className="space-y-4">
          <MyDayShifts today={data.today} myShift={data.my_shift} shifts={data.shifts} members={data.members} />
          <Panel>
            <PanelHeader title="آخر الحركة" description="أحدث تغييرات الحالة في متجرك" />
            {data.activity.length === 0 ? (
              <p className="px-4 py-6 text-center text-[11.5px] text-muted-foreground">لا حركة حديثة.</p>
            ) : (
              <ul className="divide-y divide-border">
                {data.activity.map((row) => (
                  <li key={row.id} className="flex items-start gap-2 px-4 py-2">
                    <Activity className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground" />
                    <p className="truncate text-[11.5px] text-foreground">{row.description || `تغيير إلى ${row.to_value}`}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}