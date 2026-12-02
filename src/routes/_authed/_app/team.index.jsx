import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Loader2, ShieldCheck, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { getTeam, removeTeamMember, updateTeamMember } from "@/lib/team-fns";
import { PageHeader, EmptyState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import InviteMemberDialog from "@/components/team/InviteMemberDialog";
import MemberRow from "@/components/team/MemberRow";
import { PerformancePanel } from "@/components/team/PerformancePanel";
import TeamAuditPanel from "@/components/team/TeamAuditPanel";

export const Route = createFileRoute("/_authed/_app/team/")({
  component: TeamPage,
});

function TeamPage() {
  const queryClient = useQueryClient();
  const fetchTeam = useServerFn(getTeam);
  const updateMember = useServerFn(updateTeamMember);
  const removeMember = useServerFn(removeTeamMember);

  const { data, isLoading } = useQuery({ queryKey: ["team"], queryFn: () => fetchTeam() });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["team"] });

  const updateMutation = useMutation({
    mutationFn: (payload) => updateMember({ data: payload }),
    onSuccess: () => {
      toast.success("تم تحديث العضو");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر التحديث"),
  });

  const removeMutation = useMutation({
    mutationFn: (memberId) => removeMember({ data: { member_id: memberId } }),
    onSuccess: () => {
      toast.success("تمت إزالة العضو");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذّر الحذف"),
  });

  if (isLoading || !data) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
      </div>
    );
  }

  const busy = updateMutation.isPending || removeMutation.isPending;

  return (
    <div>
      <PageHeader
        title="الفريق والصلاحيات"
        description={data.business ? `${data.seats_used}/${data.seat_limit ?? "غير محدود"} عضو فريق — ${data.store_name}` : `خطة ${data.plan_name} لا تتضمن مقاعد فريق — ${data.store_name}`}
        action={
          data.business && data.is_owner ? (
            <InviteMemberDialog
              roles={data.roles}
              departments={data.departments}
              assignable={data.assignable_permissions}
              labels={data.permission_labels}
              onDone={refresh}
            />
          ) : null
        }
      />

      {!data.business ? (
        <Card className="border-brand-200 bg-brand-50/40 p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-700">
              <Crown className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-bold text-navy-900">فريق العمل غير متاح في خطتك الحالية</h2>
              <p className="mt-1 text-sm text-navy-600">
                أضف موظفين بصلاحيات محددة: مدير متجر، مشغّل طلبات، مسؤول مخزون، أو مطّلع مالي. تُطبّق الصلاحيات على الخادم
                وكل عضو يرى متجرك فقط.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {data.roles.map((role) => (
                  <div key={role.value} className="rounded-xl border border-navy-100 bg-white p-3">
                    <p className="text-sm font-semibold text-navy-900">{role.label}</p>
                    <p className="mt-0.5 text-[11px] text-navy-500">{role.description}</p>
                  </div>
                ))}
              </div>
              <Button asChild className="mt-4 bg-brand-600 hover:bg-brand-700">
                <Link to="/billing">ترقية الاشتراك</Link>
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          <PerformancePanel />

          <Card className="flex items-center justify-between gap-3 border-navy-100 p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-navy-900 text-sm font-bold text-white">
                <Crown className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-navy-900">أنت — المالك</p>
                <p className="text-[11px] text-navy-400">صلاحية كاملة على المتجر والفريق والمالية والاشتراك</p>
              </div>
            </div>
            <span className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700">
              المالك
            </span>
          </Card>

          {data.members.length === 0 ? (
            <EmptyState
              icon={UsersRound}
              title="لا يوجد أعضاء بعد"
              description="ادعُ أول موظف وحدّد دوره وصلاحياته بدقة."
            />
          ) : (
            data.departments.map((department) => {
              const members = data.members.filter((member) => (member.department || "orders_confirmation") === department.value);
              if (!members.length) return null;
              return (
                <section key={department.value} className="space-y-2">
                  <div className="flex items-center justify-between border-b border-navy-100 pb-2">
                    <h3 className="text-sm font-semibold text-navy-800">{department.label}</h3>
                    <span className="num rounded-full bg-navy-50 px-2 py-0.5 text-[11px] text-navy-500">{members.length}</span>
                  </div>
                  {members.map((member) => (
                    <MemberRow
                      key={member.id}
                      member={member}
                      roles={data.roles}
                      departments={data.departments}
                      labels={data.permission_labels}
                      isOwner={data.is_owner}
                      busy={busy}
                      onRole={(target, role) => updateMutation.mutate({ member_id: target.id, role })}
                      onDepartment={(target, nextDepartment) => updateMutation.mutate({ member_id: target.id, department: nextDepartment })}
                      onToggle={(target) => updateMutation.mutate({ member_id: target.id, status: target.status === "suspended" ? "active" : "suspended" })}
                      onRemove={(target) => removeMutation.mutate(target.id)}
                    />
                  ))}
                </section>
              );
            })
          )}

          <p className="flex items-center gap-1.5 px-1 text-[11px] text-navy-400">
            <ShieldCheck className="h-3.5 w-3.5" /> الصلاحيات مطبّقة على الخادم: لا يمكن لعضو تجاوز دوره أو الوصول إلى متجر آخر.
          </p>

          <TeamAuditPanel />
        </div>
      )}
    </div>
  );
}