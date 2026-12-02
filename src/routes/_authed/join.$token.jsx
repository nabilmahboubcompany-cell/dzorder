import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Store, XCircle } from "lucide-react";
import { acceptInvite, getInvitePreview } from "@/lib/team-invite-fns";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authed/join/$token")({
  component: JoinPage,
});

function JoinPage() {
  const { token } = Route.useParams();
  const fetchPreview = useServerFn(getInvitePreview);
  const accept = useServerFn(acceptInvite);
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["invite-preview", token],
    queryFn: () => fetchPreview({ data: { token } }),
  });

  const join = async () => {
    setBusy(true);
    try {
      await accept({ data: { token } });
      toast.success("تم الانضمام إلى الفريق");
      window.location.href = "/dashboard";
    } catch (error) {
      toast.error(error?.message || "تعذر قبول الدعوة");
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-paper px-4">
      <Card className="w-full max-w-md p-6">
        {isLoading ? (
          <div className="grid place-items-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : !data?.valid ? (
          <div className="space-y-3 text-center">
            <XCircle className="mx-auto h-9 w-9 text-destructive" />
            <p className="font-display text-lg font-semibold text-foreground">الدعوة غير صالحة</p>
            <p className="text-[12.5px] text-muted-foreground">{data?.reason || "تحقق من الرابط أو اطلب دعوة جديدة من مالك المتجر."}</p>
            <Button asChild variant="outline" className="mt-2"><a href="/">العودة للرئيسية</a></Button>
          </div>
        ) : (
          <div className="space-y-4">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-foreground"><Store className="h-6 w-6" /></span>
            <div>
              <p className="font-display text-lg font-semibold text-foreground">دعوة للانضمام إلى {data.store_name}</p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">دورك في الفريق: <span className="font-semibold text-foreground">{data.role_label}</span></p>
              <p className="mt-1 text-[11.5px] text-muted-foreground" dir="ltr">{data.email}</p>
            </div>
            {!data.email_matches ? (
              <p className="rounded-md border border-amber-200 bg-amber-50 p-2.5 text-[12px] text-amber-800">
                الدعوة مرتبطة ببريد آخر. سجّل الدخول بالحساب المدعو ثم افتح الرابط مرة أخرى.
              </p>
            ) : null}
            <Button className="h-10 w-full gap-2" onClick={join} disabled={busy || !data.email_matches}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {data.already_active ? "فتح لوحة المتجر" : "قبول الدعوة والانضمام"}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">بالانضمام تصبح عضو فريق في هذا المتجر فقط، بصلاحيات دورك.</p>
          </div>
        )}
      </Card>
    </div>
  );
}