import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, ShieldCheck, ShieldOff, ShieldAlert, Plus, Trash2, Clock } from "lucide-react";
import {
  addSpamEntry,
  generateSpamDigest,
  removeSpamEntry,
  saveSpamSettings,
} from "@/lib/store-settings-fns";
import { getDeviceId } from "@/lib/device";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

const LEVELS = [
  { value: "off", label: "معطّل", description: "لا فحص ولا احتجاز. كل الطلبات تمر كما هي.", icon: ShieldOff },
  { value: "standard", label: "عادي", description: "يفحص الحقول المخفية والملء السريع والأرقام المحظورة.", icon: ShieldCheck },
  { value: "strict", label: "صارم", description: "يضيف فحص الجهاز والمتصفح ويكرر الفحص على كل طلب.", icon: ShieldAlert },
];

const RULES = [
  { key: "honeypot", label: "حقل مصيدة مخفي", description: "يرفض الطلب إذا امتلأ حقل لا يراه الإنسان." },
  { key: "fast_fill", label: "ملء سريع جدًا", description: "أقل من 3 ثوانٍ بين فتح الفورم والإرسال." },
  { key: "invalid_phone", label: "رقم هاتف غير صالح", description: "رقم لا يطابق صيغة الهاتف الجزائري." },
  { key: "blocked_customer", label: "زبون محظور", description: "رقم موجود في قائمة الحظر." },
  { key: "no_user_agent", label: "بدون متصفح معروف", description: "طلب بلا هوية متصفح (يعمل في المستوى الصارم)." },
];

const emptyEntry = { kind: "block", type: "phone", value: "" };

export default function SpamProtectionTab({ hub, refresh }) {
  const save = useServerFn(saveSpamSettings);
  const addEntry = useServerFn(addSpamEntry);
  const removeEntry = useServerFn(removeSpamEntry);
  const digest = useServerFn(generateSpamDigest);

  const setting = hub?.setting || {};
  const [form, setForm] = useState({
    level: "standard",
    rules: [],
    digest_enabled: false,
    digest_hour: 20,
  });
  const [entry, setEntry] = useState(emptyEntry);
  const [busy, setBusy] = useState("");
  const [digestResult, setDigestResult] = useState(null);

  useEffect(() => {
    setForm({
      level: setting.spam_level || "standard",
      rules: setting.spam_rules || [],
      digest_enabled: setting.spam_digest_enabled === true,
      digest_hour: setting.spam_digest_hour || 20,
    });
  }, [setting.spam_level, setting.spam_digest_enabled, setting.spam_digest_hour, (setting.spam_rules || []).join(",")]);

  const toggleRule = (key) =>
    setForm((current) => ({
      ...current,
      rules: current.rules.includes(key)
        ? current.rules.filter((item) => item !== key)
        : [...current.rules, key],
    }));

  const run = async (key, fn, message) => {
    setBusy(key);
    try {
      await fn();
      refresh();
      if (message) toast.success(message);
    } catch (error) {
      toast.error(error?.message || "تعذر تنفيذ الإجراء");
    } finally {
      setBusy("");
    }
  };

  const submit = () =>
    run("save", () => save({ data: form }), form.level === "off" ? "تم إيقاف الحماية" : "تم حفظ إعدادات الحماية");

  const add = (kind) =>
    run(
      `add-${kind}`,
      async () => {
        await addEntry({ data: { ...entry, kind, note: "" } });
        setEntry({ ...emptyEntry, type: entry.type });
      },
      kind === "trusted" ? "أُضيفت القيمة للقائمة الموثوقة" : "أُضيفت القيمة لقائمة الحظر",
    );

  const trustDevice = () => {
    const id = getDeviceId();
    if (!id) {
      toast.error("تعذر قراءة معرّف هذا الجهاز");
      return;
    }
    setEntry({ kind: "trusted", type: "device", value: id });
    run("trust-device", () => addEntry({ data: { kind: "trusted", type: "device", value: id, note: "جهاز المالك" } }), "تم الوثوق بهذا الجهاز");
  };

  const blocks = hub?.blocks ?? [];
  const trusted = hub?.trusted ?? [];

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title="مستوى الحماية"
          description="الطلبات المشتبه بها تُحفظ معلّقة للمراجعة ولا تُحسب في حد الخطة"
          action={
            <Button size="sm" onClick={submit} disabled={busy === "save"}>
              {busy === "save" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} حفظ
            </Button>
          }
        />
        <div className="grid gap-2 p-4 sm:grid-cols-3 sm:p-5">
          {LEVELS.map((level) => {
            const Icon = level.icon;
            const active = form.level === level.value;
            return (
              <button
                key={level.value}
                type="button"
                onClick={() => setForm({ ...form, level: level.value })}
                className={`rounded-lg border p-3 text-start transition-colors ${
                  active ? "border-primary bg-accent/60" : "border-border bg-card hover:bg-paper-2/60"
                }`}
              >
                <span className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                  <Icon className="h-4 w-4" strokeWidth={1.7} /> {level.label}
                </span>
                <span className="mt-1 block text-[11.5px] leading-relaxed text-muted-foreground">{level.description}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="قوالب القواعد" description="شغّل أو أوقف كل قاعدة بضغطة" />
          <div className="divide-y divide-border">
            {RULES.map((rule) => (
              <div key={rule.key} className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-foreground">{rule.label}</p>
                  <p className="text-[11px] text-muted-foreground">{rule.description}</p>
                </div>
                <Switch
                  checked={form.rules.includes(rule.key)}
                  onCheckedChange={() => toggleRule(rule.key)}
                  disabled={form.level === "off"}
                />
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="الملخص اليومي"
            description="يُنشئ ملخصًا في التنبيهات عند الساعة المحددة"
            action={
              <Switch
                checked={form.digest_enabled}
                onCheckedChange={(value) => setForm({ ...form, digest_enabled: value })}
              />
            }
          />
          <div className="space-y-3 p-4 sm:p-5">
            <div className="flex items-end gap-2">
              <div className="space-y-1.5">
                <Label className="text-[12px]">ساعة الإرسال</Label>
                <Input
                  type="number"
                  min="0"
                  max="23"
                  dir="ltr"
                  className="w-24"
                  value={form.digest_hour}
                  onChange={(event) => setForm({ ...form, digest_hour: Number(event.target.value) || 0 })}
                />
              </div>
              <p className="pb-2 text-[11.5px] text-muted-foreground">
                <Clock className="mb-0.5 me-1 inline h-3 w-3" /> الافتراضي 20:00 بتوقيت الجزائر
              </p>
            </div>
            <Button
              variant="outline"
              className="w-full"
              disabled={busy === "digest"}
              onClick={() =>
                run("digest", async () => {
                  const result = await digest({ data: {} });
                  setDigestResult(result);
                }, "تم إنشاء الملخص")
              }
            >
              {busy === "digest" ? <Loader2 className="h-4 w-4 animate-spin" /> : null} توليد الملخص الآن
            </Button>
            {digestResult ? (
              <p className="rounded-lg bg-paper-2/60 p-3 text-[11.5px] text-muted-foreground">
                {digestResult.held} طلب محتجز · {digestResult.flagged} طلب بعلامات اشتباه خلال 24 ساعة.
              </p>
            ) : null}
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="قوائم الحظر والقوائم الموثوقة" description="أرقام، عناوين IP، أو أجهزة" />
        <div className="space-y-3 p-4 sm:p-5">
          <div className="grid gap-2 sm:grid-cols-[120px_1fr_auto_auto]">
            <Select value={entry.type} onValueChange={(value) => setEntry({ ...entry, type: value })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="phone">رقم هاتف</SelectItem>
                <SelectItem value="ip">عنوان IP</SelectItem>
                <SelectItem value="device">جهاز</SelectItem>
              </SelectContent>
            </Select>
            <Input
              placeholder={entry.type === "phone" ? "05XXXXXXXX" : entry.type === "ip" ? "41.0.0.0" : "معرّف الجهاز"}
              value={entry.value}
              dir="ltr"
              maxLength={120}
              onChange={(event) => setEntry({ ...entry, value: event.target.value })}
            />
            <Button
              variant="outline"
              className="gap-1.5"
              disabled={busy === "add-block" || entry.value.trim().length < 3}
              onClick={() => add("block")}
            >
              {busy === "add-block" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} حظر
            </Button>
            <Button
              variant="outline"
              className="gap-1.5"
              disabled={busy === "add-trusted" || entry.value.trim().length < 3}
              onClick={() => add("trusted")}
            >
              {busy === "add-trusted" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />} موثوق
            </Button>
          </div>
          <Button variant="ghost" size="sm" className="gap-1.5 text-[12px]" onClick={trustDevice} disabled={busy === "trust-device"}>
            <ShieldCheck className="h-3.5 w-3.5" /> ثق بهذا الجهاز (لا تُحتجز طلباته)
          </Button>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-[11.5px] font-semibold text-muted-foreground">قائمة الحظر ({blocks.length})</p>
              <div className="space-y-1.5">
                {blocks.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">لا توجد قيم محظورة.</p>
                ) : (
                  blocks.map((row) => (
                    <div key={row.id} className="flex items-center justify-between gap-2 rounded-md border border-border px-2.5 py-1.5">
                      <span className="min-w-0 truncate text-[11.5px] text-foreground" dir="ltr">
                        {row.value}
                      </span>
                      <span className="shrink-0 text-[10.5px] text-muted-foreground">{row.type}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive"
                        onClick={() => run(row.id, () => removeEntry({ data: { id: row.id } }), "تم حذف القيمة")}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-[11.5px] font-semibold text-muted-foreground">موثوقة ({trusted.length})</p>
              <div className="space-y-1.5">
                {trusted.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">لا توجد أرقام أو أجهزة موثوقة.</p>
                ) : (
                  trusted.map((row) => (
                    <div key={row.id} className="flex items-center justify-between gap-2 rounded-md border border-border px-2.5 py-1.5">
                      <span className="min-w-0 truncate text-[11.5px] text-foreground" dir="ltr">
                        {row.value}
                      </span>
                      <span className="shrink-0 text-[10.5px] text-muted-foreground">{row.type}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive"
                        onClick={() => run(row.id, () => removeEntry({ data: { id: row.id } }), "تم حذف القيمة")}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
}