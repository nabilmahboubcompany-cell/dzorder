import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEFAULT_STEPS, MAX_STEPS } from "@/lib/order-form";

// تقسيم الفورم إلى خطوات: تشغيل الفورم المتعدد، عدد الخطوات وعناوينها.
export default function StepsEditor({ form, patch }) {
  const steps = Array.isArray(form.steps) && form.steps.length ? form.steps : DEFAULT_STEPS;
  const count = steps.length;

  const setCount = (next) => {
    const size = Math.min(MAX_STEPS, Math.max(2, Number(next) || 2));
    const list = Array.from({ length: size }, (_, index) => ({
      title: steps[index]?.title || DEFAULT_STEPS[index]?.title || `خطوة ${index + 1}`,
    }));
    patch({ steps: list });
  };

  const setTitle = (index, value) =>
    patch({ steps: steps.map((step, position) => (position === index ? { title: value } : step)) });

  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12.5px] font-semibold text-foreground">فورم متعدد الخطوات</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            خطوتان إلى أربع، مع تحقق عند الانتقال وحفظ مؤقت للمسودة.
          </p>
        </div>
        <Switch
          checked={form.steps_enabled === true}
          onCheckedChange={(value) => patch({ steps_enabled: value })}
          aria-label="فورم متعدد الخطوات"
        />
      </div>

      {form.steps_enabled ? (
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2">
            <Label className="text-[11px] text-muted-foreground">عدد الخطوات</Label>
            <Select value={String(count)} onValueChange={setCount}>
              <SelectTrigger className="h-8 w-24 text-[12px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[2, 3, 4].map((value) => (
                  <SelectItem key={value} value={String(value)}>
                    {value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {steps.map((step, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-paper-2 text-[10.5px] font-bold text-muted-foreground">
                {index + 1}
              </span>
              <Input
                value={step.title}
                onChange={(event) => setTitle(index, event.target.value)}
                maxLength={40}
                className="h-8 text-[12px]"
                placeholder={DEFAULT_STEPS[index]?.title}
              />
            </div>
          ))}
          <p className="text-[10.5px] leading-relaxed text-muted-foreground">
            عيّن خطوة كل خانة من إعداداتها المتقدمة. خانات بلا خطوة تظهر في الخطوة الأخيرة قبل الملخص.
          </p>
        </div>
      ) : null}
    </div>
  );
}