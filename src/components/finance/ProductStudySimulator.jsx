import { useMemo, useState } from "react";
import { FlaskConical, TrendingDown, TrendingUp } from "lucide-react";
import { simulateProductStudy } from "@/lib/profit";
import { formatMoney } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const FIELDS = [
  { key: "price", label: "سعر البيع", suffix: "دج" },
  { key: "productCost", label: "سعر الشراء", suffix: "دج" },
  { key: "deliveryPaid", label: "تكلفة التوصيل", suffix: "دج" },
  { key: "deliveryCharged", label: "توصيل يدفعه الزبون", suffix: "دج" },
  { key: "adCostPerConfirmed", label: "تكلفة إعلان لكل طلب مؤكد", suffix: "دج" },
  { key: "perOrderCost", label: "تكاليف لكل طلب (تغليف/عمولة)", suffix: "دج" },
  { key: "confirmRate", label: "نسبة التأكيد المتوقعة", suffix: "%" },
  { key: "deliveryRate", label: "نسبة التوصيل من المؤكد", suffix: "%" },
  { key: "ordersPerDay", label: "طلبات/يوم", suffix: "طلب" },
];

const DEFAULTS = {
  price: 4900,
  productCost: 1500,
  deliveryPaid: 800,
  deliveryCharged: 0,
  adCostPerConfirmed: 1200,
  perOrderCost: 100,
  confirmRate: 60,
  deliveryRate: 80,
  ordersPerDay: 15,
};

export default function ProductStudySimulator({ defaults }) {
  const [form, setForm] = useState({ ...DEFAULTS, ...(defaults || {}) });

  const study = useMemo(() => simulateProductStudy(form), [form]);
  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: Number(event.target.value) || 0 }));

  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <div key={field.key}>
            <Label htmlFor={`study-${field.key}`} className="text-[12px] text-muted-foreground">
              {field.label}
            </Label>
            <div className="mt-1 flex items-center gap-2">
              <Input
                id={`study-${field.key}`}
                type="number"
                inputMode="decimal"
                value={form[field.key]}
                onChange={set(field.key)}
                className="num"
              />
              <span className="whitespace-nowrap text-[11px] text-muted-foreground">{field.suffix}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <div
          className={cn(
            "rounded-lg border p-4",
            study.viable ? "border-primary/30 bg-accent" : "border-destructive/30 bg-destructive/5",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-medium text-muted-foreground">ما يبقى لكل طلب موصّل</p>
            {study.viable ? (
              <TrendingUp className="h-4 w-4 text-accent-foreground" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
          </div>
          <p
            className={cn(
              "num mt-2 font-display text-[28px] font-bold leading-none",
              study.viable ? "text-accent-foreground" : "text-destructive",
            )}
          >
            {formatMoney(study.profitPerDelivered)}
          </p>
          <p className="mt-2 text-[11.5px] text-muted-foreground">
            هامش قبل الإعلان {formatMoney(study.marginBeforeAds)} · الإعلان لكل موصّل {formatMoney(study.adCostPerDelivered)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "الربح اليومي", value: formatMoney(study.profitPerDay) },
            { label: "الربح الشهري", value: formatMoney(study.profitPerMonth) },
            { label: "طلبات موصّلة/يوم", value: `${study.deliveredPerDay}` },
            { label: "أقصى إعلان/طلب مؤكد", value: formatMoney(study.breakEvenPerConfirmed) },
          ].map((item) => (
            <div key={item.label} className="dz-panel-3d rounded-lg border border-border bg-card px-3 py-2.5">
              <p className="text-[11px] text-muted-foreground">{item.label}</p>
              <p className="num mt-1 text-[14px] font-semibold text-foreground">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2 rounded-md border border-border bg-paper-2/60 p-3 text-[11.5px] leading-relaxed text-muted-foreground">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            الإعلان يشتري طلبات مؤكدة، والدفع لا يحدث إلا للطلبات الموصّلة: لذلك تُقسم تكلفة الإعلان على نسبة التوصيل.
            إن تجاوزت تكلفة الطلب المؤكد «أقصى إعلان»، فكل طلب إضافي يخسر مالاً.
          </p>
        </div>
      </div>
    </div>
  );
}