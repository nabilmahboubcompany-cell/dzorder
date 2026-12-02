export function Testimonials({ items = [] }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="border-t border-border bg-paper py-20 lg:py-32">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">آراء البائعين</p>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.5rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            تجارب حقيقية من مستخدمي DzOrder
          </h2>
        </div>

        <div className="mt-12 grid gap-y-10 sm:grid-cols-3 sm:gap-y-0 sm:divide-x sm:divide-x-reverse sm:divide-border">
          {items.slice(0, 3).map((item) => (
            <figure key={item.id || item.name} className="sm:px-8 sm:first:ps-0 sm:last:pe-0">
              <span aria-hidden="true" className="block font-display text-[64px] font-bold leading-[0.7] text-primary">”</span>
              <blockquote className="mt-4 text-[19px] leading-[1.7] text-foreground sm:text-[21px]">{item.quote}</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-paper-3 font-display text-[16px] font-semibold text-foreground">
                  {(item.name || "?").slice(0, 1)}
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-foreground">{item.name}</span>
                  <span className="block text-[12px] text-muted-foreground">{item.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
