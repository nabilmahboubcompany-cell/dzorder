import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function TextSection({ section, theme }) {
  const values = section.values;
  const look = lookFor(theme);
  if (!values.body && !values.title) return null;

  return (
    <section className={cn("pt-8", look.section)}>
      <div className={cn("bg-white p-5 sm:p-6", look.card, radiusClassFor(theme))}>
        <SectionHeading title={values.title} theme={theme} />
        <p className={cn("mt-3 whitespace-pre-line text-[13px] leading-relaxed", look.muted)}>{values.body}</p>
      </div>
    </section>
  );
}