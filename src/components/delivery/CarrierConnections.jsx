import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Plug, RefreshCw, Trash2, XCircle } from "lucide-react";
import {
  connectCarrier,
  disconnectCarrier,
  getCarrierIntegrations,
  setCarrierActive,
  testCarrierConnection,
} from "@/lib/carrier-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const STATUS_STYLE = {
  connected: "bg-emerald-50 text-emerald-700",
  error: "bg-red-50 text-red-600",
  needs_credentials: "bg-amber-50 text-amber-700",
  disconnected: "bg-muted text-muted-foreground",
};

export default function CarrierConnections() {
  const queryClient = useQueryClient();
  const [dialogProvider, setDialogProvider] = useState(null);
  const [form, setForm] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ["carrier-integrations"],
    queryFn: () => getCarrierIntegrations(),
  });

  const providers = data?.providers ?? [];
  const integrations = data?.integrations ?? [];
  const byProvider = useMemo(
    () => Object.fromEntries(integrations.map((row) => [row.provider, row])),
    [integrations],
  );

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["carrier-integrations"] });
    queryClient.invalidateQueries({ queryKey: ["shipping-queue"] });
  };

  const connect = useMutation({
    mutationFn: (payload) => connectCarrier({ data: payload }),
    onSuccess: (result) => {
      toast.success(`تم ربط ${result?.integration?.provider_name || "الشركة"} — ${result?.detail || "المفاتيح صالحة"}`);
      setDialogProvider(null);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الربط"),
  });

  const test = useMutation({
    mutationFn: (id) => testCarrierConnection({ data: { id } }),
    onSuccess: (result) => {
      if (result?.ok) toast.success(result.detail || "الاتصال سليم");
      else toast.error(result?.detail || "فشل الاتصال");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "فشل الاختبار"),
  });

  const toggle = useMutation({
    mutationFn: (payload) => setCarrierActive({ data: payload }),
    onSuccess: refresh,
    onError: (error) => toast.error(error?.message || "تعذر التحديث"),
  });

  const disconnect = useMutation({
    mutationFn: (id) => disconnectCarrier({ data: { id } }),
    onSuccess: () => {
      toast.success("تم فصل الشركة");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الفصل"),
  });

  const openConnect = (provider) => {
    setForm({
      origin_wilaya_code: data?.store?.wilaya_code || "",
      origin_wilaya_name: data?.store?.wilaya_name || "",
      sender_name: data?.store?.name || "",
      sender_phone: data?.store?.phone || "",
      default_delivery_type: "home",
      ecotrack_company: "",
      credentials: {},
    });
    setDialogProvider(provider);
  };

  const submit = () => {
    if (!dialogProvider) return;
    connect.mutate({
      provider: dialogProvider.id,
      credentials: form.credentials || {},
      ecotrack_company: dialogProvider.requiresCompany ? form.ecotrack_company : undefined,
      origin_wilaya_code: form.origin_wilaya_code,
      origin_wilaya_name: form.origin_wilaya_name,
      sender_name: form.sender_name,
      sender_phone: form.sender_phone,
      default_delivery_type: form.default_delivery_type,
    });
  };

  if (isLoading) {
    return (
      <div className="grid place-items-center py-10">
        <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Plug className="h-4 w-4 text-brand-600" /> شركات التوصيل المرتبطة
        </CardTitle>
        <p className="text-[12px] text-muted-foreground">
          اربط حسابك بمفاتيح API لإنشاء الطرود ومزامنة الحالات تلقائياً. تُشفّر المفاتيح على الخادم ولا تظهر مرة أخرى.
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {providers.map((provider) => {
          const row = byProvider[provider.id];
          return (
            <div key={provider.id} className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[13.5px] font-semibold text-foreground">{provider.name}</p>
                  {row ? (
                    <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", STATUS_STYLE[row.status] || STATUS_STYLE.disconnected)}>
                      {row.status === "connected" ? "مرتبطة" : row.status === "error" ? "خطأ اتصال" : "غير مرتبطة"}
                    </span>
                  ) : null}
                  {row?.is_active ? <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-semibold text-brand-700">مفعّلة للإنشاء</span> : null}
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground" dir="ltr">{provider.docs}</p>
                {row?.last_error ? <p className="mt-1 text-[11px] text-red-600">{row.last_error}</p> : null}
                {row?.last_test_at && !row.last_error ? (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    آخر اختبار: {new Date(row.last_test_at).toLocaleString("ar-DZ", { dateStyle: "short", timeStyle: "short" })}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {row ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      disabled={test.isPending}
                      onClick={() => test.mutate(row.id)}
                    >
                      {test.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                      اختبار الاتصال
                    </Button>
                    <div className="flex items-center gap-1.5">
                      <Switch
                        checked={!!row.is_active}
                        onCheckedChange={(value) => toggle.mutate({ id: row.id, is_active: value })}
                        aria-label="تفعيل الشركة لإنشاء الطرود"
                      />
                      <span className="text-[11px] text-muted-foreground">مفعّلة</span>
                    </div>
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => disconnect.mutate(row.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </>
                ) : (
                  <Button size="sm" className="gap-1.5 bg-brand-600 hover:bg-brand-700" onClick={() => openConnect(provider)}>
                    <Plug className="h-3.5 w-3.5" /> ربط الحساب
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>

      <Dialog open={!!dialogProvider} onOpenChange={(open) => !open && setDialogProvider(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>ربط {dialogProvider?.name}</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            {(dialogProvider?.credentials || []).map((field) => (
              <div key={field.key}>
                <Label className="mb-1 block text-[12px]">{field.label}</Label>
                <Input
                  type={field.secret ? "password" : "text"}
                  value={form.credentials?.[field.key] || ""}
                  placeholder={field.placeholder}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      credentials: { ...(current.credentials || {}), [field.key]: event.target.value },
                    }))
                  }
                />
              </div>
            ))}

            {dialogProvider?.requiresCompany ? (
              <div>
                <Label className="mb-1 block text-[12px]">اسم شركة Ecotrack (subdomain)</Label>
                <Input
                  value={form.ecotrack_company || ""}
                  placeholder="dhd / anderson / …"
                  dir="ltr"
                  onChange={(event) => setForm((current) => ({ ...current, ecotrack_company: event.target.value }))}
                />
                <p className="mt-1 text-[11px] text-muted-foreground">يُبنى عنوان الـAPI هكذا: company.ecotrack.dz</p>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="mb-1 block text-[12px]">رقم ولاية الانطلاق</Label>
                <Input
                  value={form.origin_wilaya_code || ""}
                  onChange={(event) => setForm((current) => ({ ...current, origin_wilaya_code: event.target.value }))}
                />
              </div>
              <div>
                <Label className="mb-1 block text-[12px]">اسم ولاية الانطلاق</Label>
                <Input
                  value={form.origin_wilaya_name || ""}
                  onChange={(event) => setForm((current) => ({ ...current, origin_wilaya_name: event.target.value }))}
                />
              </div>
              <div>
                <Label className="mb-1 block text-[12px]">اسم المرسل</Label>
                <Input
                  value={form.sender_name || ""}
                  onChange={(event) => setForm((current) => ({ ...current, sender_name: event.target.value }))}
                />
              </div>
              <div>
                <Label className="mb-1 block text-[12px]">هاتف المرسل</Label>
                <Input
                  value={form.sender_phone || ""}
                  dir="ltr"
                  onChange={(event) => setForm((current) => ({ ...current, sender_phone: event.target.value }))}
                />
              </div>
            </div>

            <div>
              <Label className="mb-1 block text-[12px]">نوع التوصيل الافتراضي</Label>
              <Select
                value={form.default_delivery_type || "home"}
                onValueChange={(value) => setForm((current) => ({ ...current, default_delivery_type: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="home">توصيل للمنزل</SelectItem>
                  <SelectItem value="office">استلام من المكتب (Stopdesk)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <p className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> نختبر المفاتيح قبل الحفظ؛ لا تُخزّن مفاتيح خاطئة.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogProvider(null)}>إلغاء</Button>
            <Button className="bg-brand-600 hover:bg-brand-700" disabled={connect.isPending} onClick={submit}>
              {connect.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plug className="h-4 w-4" />} ربط واختبار
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}