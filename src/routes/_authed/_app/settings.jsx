import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, LifeBuoy, UserRound } from "lucide-react";
// Base44 removed - using cookie-based auth
import { useAuth } from "@/lib/AuthContext";
import { getSettingsHub } from "@/lib/store-settings-fns";
import { PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SETTINGS_TABS } from "@/components/settings/shared";
import ProjectProfileTab from "@/components/settings/ProjectProfileTab";
import PlanBillingTab from "@/components/settings/PlanBillingTab";
import CustomStatusesTab from "@/components/settings/CustomStatusesTab";
import StockLocationsTab from "@/components/settings/StockLocationsTab";
import SpamProtectionTab from "@/components/settings/SpamProtectionTab";
import PixelsTab from "@/components/settings/PixelsTab";
import DomainsTab from "@/components/settings/DomainsTab";

export const Route = createFileRoute("/_authed/_app/settings")({
  component: SettingsPage,
});

const TAB_COMPONENTS = {
  profile: ProjectProfileTab,
  plan: PlanBillingTab,
  statuses: CustomStatusesTab,
  locations: StockLocationsTab,
  spam: SpamProtectionTab,
  pixels: PixelsTab,
  domains: DomainsTab,
};

function SettingsPage() {
  const { user, refresh: refreshAuth } = useAuth();
  const fetchHub = useServerFn(getSettingsHub);
  const [tab, setTab] = useState("profile");
  const [account, setAccount] = useState({ full_name: "", phone: "" });
  const [savingAccount, setSavingAccount] = useState(false);

  const { data: hub, isLoading, refetch } = useQuery({
    queryKey: ["settings-hub"],
    queryFn: () => fetchHub({ data: {} }),
    staleTime: 10_000,
  });

  useEffect(() => {
    if (user) setAccount({ full_name: user.full_name || "", phone: user.phone || "" });
  }, [user]);

  const saveAccount = async () => {
    setSavingAccount(true);
    try {
      // TODO: Implement server-side profile update endpoint
      await fetch("/api/auth/update-profile", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ full_name: account.full_name, phone: account.phone }) });
      await refreshAuth();
      toast.success("تم حفظ بيانات الحساب");
    } catch {
      toast.error("تعذر الحفظ");
    } finally {
      setSavingAccount(false);
    }
  };

  const Active = TAB_COMPONENTS[tab] || ProjectProfileTab;

  return (
    <div>
      <PageHeader
        title="إعدادات المتجر"
        description="هوية المشروع، الخطة، الحالات، المواقع، الحماية، التتبع والنطاقات"
        action={
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link to="/support">
              <LifeBuoy className="h-3.5 w-3.5" /> الدعم
            </Link>
          </Button>
        }
      />

      <div className="mb-5 overflow-x-auto">
        <div className="inline-flex min-w-full gap-1 rounded-lg border border-border bg-card p-1">
          {SETTINGS_TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setTab(item.value)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                tab === item.value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-paper-2 hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading || !hub ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-4">
          <Active hub={hub} refresh={() => refetch()} />

          <Panel>
            <PanelHeader
              title="حسابك الشخصي"
              description="بياناتك كمالك للمتجر — لا تظهر للزبائن"
              action={
                <span className="grid h-8 w-8 place-items-center rounded-md bg-paper-2 text-muted-foreground">
                  <UserRound className="h-4 w-4" strokeWidth={1.75} />
                </span>
              }
            />
            <div className="grid gap-3 p-4 sm:grid-cols-3 sm:p-5">
              <div className="space-y-1.5">
                <Label className="text-[12px]">البريد الإلكتروني</Label>
                <Input value={user?.email || ""} disabled dir="ltr" className="bg-paper-2/60" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px]">الاسم الكامل</Label>
                <Input value={account.full_name} onChange={(event) => setAccount({ ...account, full_name: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px]">رقم الهاتف</Label>
                <Input dir="ltr" value={account.phone} onChange={(event) => setAccount({ ...account, phone: event.target.value })} />
              </div>
              <div className="sm:col-span-3">
                <Button onClick={saveAccount} disabled={savingAccount} className="h-10 gap-2">
                  {savingAccount ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ بيانات الحساب
                </Button>
              </div>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}