import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { getTeam, getTeamMember, updateTeamMember } from "@/lib/team-fns";
import { formatDateTime } from "@/lib/constants";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import PermissionPicker from "@/components/team/PermissionPicker";

export const Route = createFileRoute("/_authed/_app/team/$memberId")({
  component: TeamMemberPage,
});

const ACTIVITY_LABELS = {
  invite: "دعوة عضو",
  role_change: "تغيير الدور",
  suspend: "إيقاف الوصول",
  activate: "تفعيل الوصول",
  remove: "إزالة من الفريق",
  permissions: "تعديل الصلاحيات",
};

function TeamMemberPage() {
  const { memberId } = Route.useParams();
  const queryClient = useQueryClient();
  const fetchMember = useServerFn(getTeamMember);
  const fetchTeam = useServerFn(getTeam);
  const updateMember = useServerFn(updateTeamMember);
  const [permissions, setPermissions] = useState([]);

  const { data, isLoading } = useQuery({
    queryKey: ["team-member", memberId],
    queryFn: () => fetchMember({ data: { member_id: memberId } }),
  });
  const { data: team } = useQuery({ queryKey: ["team"], queryFn: () => fetchTeam() });

  useEffect(() => {
    if (data?.member) setPermissions(data.member.permissions || []);
  }, [data?.member?.id, data?.member?.permissions]);

  const saveMutation = useMutation({
    mutationFn: () => updateMember({ data: { member_id: memberId, permissions } }),
    onSuccess: () => {
      toast.success("تم حفظ الصلاحيات");
      queryClient.invalidateQueries({ queryKey: ["team-member", memberId] });
      queryClient.invalidateQueries({ queryKey: ["team"] });
    },
    onError: (error) => toast.error(error?.message || "تعذّر الحفظ"),
  });

  if (isLoading || !data) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
      </div>
    );
  }

  const { member, activity, is_owner } = data;
  const labels = team?.permission_labels || {};

  return (
    <div>
      <Link to="/team" className="mb-3 inline-flex items-center gap-1.5 text-xs text-navy-500 hover:text-brand-700">
        <ArrowRight className="h-3.5 w-3.5" /> الفريق
      </Link>

      <PageHeader
        title={member.full_name || member.email}
        description={`${member.role_label} • ${member.status === "active" ? "نشط" : member.status === "suspended" ? "موقوف" : "دعوة معلّقة"}`}
      />

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="border-navy-100 p-5">
          <h2 className="font-display text-base font-bold text-navy-900">الصلاحيات</h2>
          <p className="mt-1 text-[11px] text-navy-500">
            {is_owner
              ? "عدّل ما يستطيع هذا العضو فعله. لا تشمل الصلاحيات المالية أو إدارة الفريق أو تغيير ملكية المتجر."
              : "تعديل الصلاحيات متاح لمالك المتجر فقط."}
          </p>
          <div className="mt-3">
            <PermissionPicker
              assignable={team?.assignable_permissions || []}
              labels={labels}
              value={permissions}
              onChange={setPermissions}
              disabled={!is_owner}
            />
          </div>
          {is_owner ? (
            <Button
              className="mt-4 gap-2 bg-brand-600 hover:bg-brand-700"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              حفظ الصلاحيات
            </Button>
          ) : null}
        </Card>

        <Card className="border-navy-100 p-5">
          <h2 className="font-display text-base font-bold text-navy-900">سجل النشاط</h2>
          {activity.length === 0 ? (
            <p className="mt-3 text-xs text-navy-400">لا يوجد نشاط مسجّل بعد.</p>
          ) : (
            <ol className="mt-3 space-y-3">
              {activity.map((row) => (
                <li key={row.id} className="border-r-2 border-brand-100 pr-3">
                  <p className="text-xs font-semibold text-navy-800">{ACTIVITY_LABELS[row.action] || row.action}</p>
                  {row.details ? <p className="text-[11px] text-navy-500">{row.details}</p> : null}
                  <p className="text-[10px] text-navy-400">{formatDateTime(row.created_date)}</p>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-4 rounded-lg bg-navy-50 p-3 text-[11px] text-navy-500">
            <p>البريد: <span dir="ltr">{member.email}</span></p>
            <p className="mt-1">تاريخ الدعوة: {formatDateTime(member.invited_at)}</p>
            {member.joined_at ? <p className="mt-1">أول دخول: {formatDateTime(member.joined_at)}</p> : null}
          </div>
        </Card>
      </div>
    </div>
  );
}