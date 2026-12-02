import { PackageCheck, PhoneCall, Truck } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const ICONS = [PhoneCall, Truck, PackageCheck];

// "Why buy from us" band + the three order steps. Shared by the store home and
// the landing pages so both read as the same designed brand.
export default function StoreBenefits({ theme, t, className }) {
  const look = lookFor(theme);
  const benefits = [
    { title: t("benefit_1"), sub: t("benefit_1_sub") },
    { title: t("benefit_2"), sub: t("benefit_2_sub") },
    { title: t("benefit_3"), sub: t("benefit_3_sub") },
  ];
  const steps = [
    { title: t("step_1"), sub: t("step_1_sub") },
    { title: t("step_2"), sub: t("step_2_sub") },
    { title: t("step_3"), sub: t("step_3_sub") },
  ];

  return (
    <section className={cn(look.section, className)}>
      <SectionHeading eyebrow={t("order_steps")} title={t("benefits_title")} description={t("benefits_sub")} theme={theme} />

      <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
        {benefits.map((benefit, index) => {
          const Icon = ICONS[index];
          return (
            <div key={benefit.title} className={cn("bg-white p-4", look.card, radiusClassFor(theme))}>
              <span
                className="grid h-9 w-9 place-items-center rounded-full"
                style={{ backgroundColor: "color-mix(in srgb, var(--shop-primary) 12%, white)", color: "var(--shop-primary)" }}
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <p className={cn("mt-2.5 text-[13px] font-semibold", look.ink)}>{benefit.title}</p>
              <p className={cn("mt-1 text-[11.5px] leading-relaxed", look.muted)}>{benefit.sub}</p>
            </div>
          );
        })}
      </div>

      <ol className={cn("mt-3 grid gap-2.5 sm:grid-cols-3", look.wocart && "sm:gap-0")}>
        {steps.map((step, index) => (
          <li
            key={step.title}
            className={cn(
              "flex items-start gap-3 bg-white px-4 py-3",
              look.card,
              radiusClassFor(theme),
              look.wocart && "border-0 border-b border-[#dfe2e6] last:border-b-0 sm:border-b-0 sm:border-s sm:first:border-s-0",
            )}
          >
            <span
              className="num grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10.5px] font-bold text-white"
              style={{ backgroundColor: "var(--shop-primary)" }}
            >
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className={cn("text-[12.5px] font-semibold", look.ink)}>{step.title}</p>
              <p className={cn("mt-0.5 text-[11px] leading-relaxed", look.muted)}>{step.sub}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}