import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckCircle2, Copy, ExternalLink, Globe, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { addStoreDomain, removeStoreDomain, verifyStoreDomain } from "@/lib/store-settings-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

const STATUS = {
  pending: { label: "بانتظار التحقق", chip: "chip-warning" },
  verifying: { label: "جارٍ التحقق", chip: "chip-info" },
  active: { label: "نشط", chip: "chip-success" },
  failed: { label: "فشل التحقق", chip: "chip-danger" },
};

function copy(value) {
  if (typeof navigator === "undefined" || !navigator.clipboard) return;
  navigator.clipboard.writeText(value).then(
    () => toast.success("تم النسخ"),
    () => toast.error("تعذر النسخ"),
  );
}

export default function DomainsTab({ hub, refresh }) {
  const add = useServerFn(addStoreDomain);
  const verify = useServerFn(verifyStoreDomain);
  const remove = useServerFn(removeStoreDomain);
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState("");

  const domains = (hub?.domains ?? []).filter((row) => row.kind === "custom");
  const publicUrl = hub?.public_url || "";
  const slug = hub?.store?.slug || "";

  const submit = async () => {
    if (domain.trim().length < 4) {
      toast.error("أدخل نطاقًا صحيحًا");
      return;
    }
    setBusy("add");
    try {
      await add({ data: { domain } });
      setDomain("");
      refresh();
      toast.success("تمت إضافة النطاق — أكمل خطوات DNS ثم اضغط تحقق");
    } catch (error) {
      toast.error(error?.message || "تعذر إضافة النطاق");
    } finally {
      setBusy("");
    }
  };

  const check = async (id) => {
    setBusy(id);
    try {
      const result = await verify({ data: { id } });
      refresh();
      toast[result.verified ? "success" : "error"](result.message);
    } catch (error) {
      toast.error(error?.message || "تعذر التحقق");
    } finally {
      setBusy("");
    }
  };

  const drop = async (id) => {
    setBusy(id);
    try {
      await remove({ data: { id } });
      refresh();
      toast.success("تم إزالة النطاق");
    } catch (error) {
      toast.error(error?.message || "تعذر الإزالة");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader title="النطاق المجاني" description="رابط متجرك الجاهز على المنصة" />
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <p className="truncate font-display text-[15px] font-semibold text-foreground" dir="ltr">
              {publicUrl || `${slug}.dzorder.app`}
            </p>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">مجاني ومفعّل تلقائيًا مع كل متجر.</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => copy(publicUrl)}>
              <Copy className="h-3.5 w-3.5" /> نسخ
            </Button>
            <Button asChild size="sm" className="gap-1.5">
              <a href={publicUrl || `/shop/${slug}`} target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5" /> عرض المتجر
              </a>
            </Button>
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title="نطاق مخصص" description="اربط نطاقك الخاص بالمتجر" />
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              dir="ltr"
              placeholder="mystore.com"
              value={domain}
              maxLength={120}
              onChange={(event) => setDomain(event.target.value)}
            />
            <Button className="shrink-0 gap-1.5" onClick={submit} disabled={busy === "add"}>
              {busy === "add" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} إضافة نطاق
            </Button>
          </div>
          <p className="rounded-lg border border-border bg-paper-2/50 p-3 text-[11.5px] leading-relaxed text-muted-foreground">
            لا يمكن ربط نطاق مستخدم في متجر آخر على المنصة. بعد التحقق يجب إضافة النطاق أيضًا في صفحة «النطاقات» بلوحة Base44
            لتوجيه الزوار إلى متجرك.
          </p>
        </div>

        <div className="divide-y divide-border">
          {domains.length === 0 ? (
            <p className="p-5 text-[12.5px] text-muted-foreground">لا يوجد نطاق مخصص بعد.</p>
          ) : (
            domains.map((row) => {
              const meta = STATUS[row.status] || STATUS.pending;
              return (
                <div key={row.id} className="space-y-3 px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                      <span className="text-[13px] font-medium text-foreground" dir="ltr">
                        {row.domain}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${meta.chip}`}>{meta.label}</span>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        disabled={busy === row.id}
                        onClick={() => check(row.id)}
                      >
                        {busy === row.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                        تحقق
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 text-destructive"
                        disabled={busy === row.id}
                        onClick={() => drop(row.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> إزالة
                      </Button>
                    </div>
                  </div>

                  <ol className="space-y-2 rounded-lg border border-border bg-paper-2/40 p-3 text-[11.5px] leading-relaxed text-muted-foreground">
                    <li>
                      <span className="font-semibold text-foreground">1.</span> في مزود النطاق أضف سجل CNAME للاسم{" "}
                      <code dir="ltr" className="rounded bg-card px-1">@</code> يشير إلى{" "}
                      <code dir="ltr" className="rounded bg-card px-1">dzorder.base44.app</code>
                      <button type="button" className="ms-1 text-primary hover:underline" onClick={() => copy("dzorder.base44.app")}>
                        نسخ
                      </button>
                    </li>
                    <li>
                      <span className="font-semibold text-foreground">2.</span> أنشئ الملف{" "}
                      <code dir="ltr" className="rounded bg-card px-1">/.well-known/dzorder-verify.txt</code> على النطاق ويحتوي
                      الرمز التالي فقط:
                      <span className="mt-1 flex items-center gap-2">
                        <code dir="ltr" className="min-w-0 flex-1 truncate rounded bg-card px-1.5 py-0.5">{row.verify_token}</code>
                        <button type="button" className="shrink-0 text-primary hover:underline" onClick={() => copy(row.verify_token)}>
                          نسخ
                        </button>
                      </span>
                    </li>
                    <li>
                      <span className="font-semibold text-foreground">3.</span> اضغط «تحقق» — يقرأ النظام الملف ويصدر الشهادة.
                      الحالة الحالية: <span className="font-medium text-foreground">{row.certificate || "لم تُصدر بعد"}</span>
                    </li>
                  </ol>
                  {row.error ? <p className="text-[11px] text-destructive">{row.error}</p> : null}
                  {row.status === "active" ? (
                    <p className="flex items-center gap-1.5 text-[11.5px] text-primary">
                      <CheckCircle2 className="h-3.5 w-3.5" /> النطاق موثّق وجاهز للربط من لوحة Base44.
                    </p>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </Panel>
    </div>
  );
}