import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Copy, KeyRound, Loader2, Plus, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { createApiKey, listApiKeys, revokeApiKey } from "@/lib/api-keys-fns";
import { API_SCOPES, scopeLabel } from "@/lib/api-scopes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

const dateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { timeZone: "UTC", dateStyle: "short", timeStyle: "short" });
};

export default function ApiKeysPanel() {
  const queryClient = useQueryClient();
  const fetchKeys = useServerFn(listApiKeys);
  const createKey = useServerFn(createApiKey);
  const revoke = useServerFn(revokeApiKey);
  const { data = [], isLoading } = useQuery({ queryKey: ["api-keys"], queryFn: () => fetchKeys() });

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState(["products:read", "orders:read"]);
  const [rateLimit, setRateLimit] = useState("60");
  const [createdKey, setCreatedKey] = useState(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);

  const createMutation = useMutation({
    mutationFn: () => createKey({ data: { name, scopes, rate_limit_per_min: Number(rateLimit) } }),
    onSuccess: (result) => {
      setCreatedKey(result);
      setOpen(false);
      setName("");
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
      queryClient.invalidateQueries({ queryKey: ["integration-log"] });
      toast.success("تم إنشاء المفتاح — انسخه الآن");
    },
    onError: (error) => toast.error(error?.message || "تعذّر إنشاء المفتاح"),
  });

  const revokeMutation = useMutation({
    mutationFn: (id) => revoke({ data: { id } }),
    onSuccess: () => {
      toast.success("تم إلغاء المفتاح");
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
      queryClient.invalidateQueries({ queryKey: ["integration-log"] });
    },
    onError: (error) => toast.error(error?.message || "تعذّر الإلغاء"),
  });

  const toggleScope = (value) =>
    setScopes((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("تم النسخ");
    } catch {
      toast.error("تعذّر النسخ — حدّد النص يدوياً");
    }
  };

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title="مفاتيح API"
          description="مفتاح بصلاحيات محددة لكل نظام خارجي — يُعرض مرة واحدة فقط"
          action={
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1.5"><Plus className="h-3.5 w-3.5" /> مفتاح جديد</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>إنشاء مفتاح API</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label className="text-[12px]">اسم المفتاح</Label>
                    <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="نظام المستودع" className="mt-1 h-9 text-[12.5px]" />
                  </div>
                  <div>
                    <Label className="text-[12px]">الصلاحيات</Label>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {API_SCOPES.map((scope) => (
                        <label key={scope.value} className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-2.5 py-1.5 text-[11.5px]">
                          <Checkbox checked={scopes.includes(scope.value)} onCheckedChange={() => toggleScope(scope.value)} />
                          {scope.label}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-[12px]">حد الاستخدام</Label>
                    <Select value={rateLimit} onValueChange={setRateLimit}>
                      <SelectTrigger className="mt-1 h-9 text-[12px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["30", "60", "120", "300"].map((value) => (
                          <SelectItem key={value} value={value}>{value} طلب / دقيقة</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button className="w-full gap-2" onClick={() => createMutation.mutate()} disabled={createMutation.isPending || name.trim().length < 2 || !scopes.length}>
                    {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                    إنشاء المفتاح
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          }
        />

        {createdKey ? (
          <div className="border-b border-border bg-accent/40 p-4 sm:px-5">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-accent-foreground">
              <AlertTriangle className="h-4 w-4" /> هذا المفتاح لن يُعرض مرة أخرى
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code dir="ltr" className="min-w-0 flex-1 truncate rounded-md border border-border bg-card px-3 py-2 font-mono text-[11.5px]">
                {createdKey.key}
              </code>
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => copy(createdKey.key)}>
                <Copy className="h-3.5 w-3.5" /> نسخ
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setCreatedKey(null)}>تم</Button>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              الصلاحيات: {createdKey.scopes.map(scopeLabel).join(" · ")}
            </p>
          </div>
        ) : null}

        {isLoading ? (
          <div className="grid place-items-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : !data.length ? (
          <div className="px-4 py-10 text-center text-[12.5px] text-muted-foreground">لا توجد مفاتيح بعد.</div>
        ) : (
          <div className="divide-y divide-border">
            {data.map((key) => (
              <div key={key.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[12.5px] font-semibold">
                    {key.name}
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${key.is_active ? "chip-success" : "chip-neutral"}`}>
                      {key.is_active ? "نشط" : "ملغى"}
                    </span>
                  </p>
                  <p dir="ltr" className="mt-0.5 font-mono text-[11px] text-muted-foreground">{key.prefix}••••</p>
                  <p className="mt-1 text-[10.5px] text-muted-foreground">
                    {key.scopes.map(scopeLabel).join(" · ")} — {key.rate_limit_per_min}/دقيقة · {key.request_count} طلب · آخر استخدام {dateLabel(key.last_used_at)}
                  </p>
                </div>
                {key.is_active ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 gap-1 text-[11px] text-destructive"
                    onClick={() => revokeMutation.mutate(key.id)}
                    disabled={revokeMutation.isPending}
                  >
                    <ShieldOff className="h-3 w-3" /> إلغاء
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader title="نقاط النهاية" description="استخدم المفتاح في ترويسة Authorization: Bearer" />
        <div className="space-y-2 p-4 text-[11.5px] sm:px-5">
          <p dir="ltr" className="rounded-md border border-border bg-paper-2/50 px-3 py-2 font-mono">
            GET {origin}/api/v1/products?limit=50
          </p>
          <p dir="ltr" className="rounded-md border border-border bg-paper-2/50 px-3 py-2 font-mono">
            POST {origin}/api/v1/products
          </p>
          <p dir="ltr" className="rounded-md border border-border bg-paper-2/50 px-3 py-2 font-mono">
            GET {origin}/api/v1/orders?status=confirmed
          </p>
          <p className="text-muted-foreground">
            الجسم في POST: name, price, sku, stock_quantity, description. يتطلب المفتاح صلاحية products:write.
          </p>
        </div>
      </Panel>
    </div>
  );
}