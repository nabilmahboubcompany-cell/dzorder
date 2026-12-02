const TOOLS = [
  "Shopify",
  "YouCan",
  "WooCommerce",
  "Google Sheets",
  "Meta Pixel",
  "TikTok Pixel",
  "WhatsApp",
  "Ecotrack",
];

export default function IntegrationsStrip() {
  return (
    <section id="integrations" aria-label="التكاملات" className="scroll-mt-20 border-y border-border bg-paper-2 py-10 lg:py-12">
      <div className="container-page">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          يخدم مع الأدوات اللي راك تستعملها
        </p>
        <ul className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {TOOLS.map((tool) => (
            <li
              key={tool}
              dir="ltr"
              className="rounded-lg border border-border bg-card px-3.5 py-2 text-[12px] font-semibold text-foreground/80"
            >
              {tool}
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-4 max-w-xl text-center text-[12px] leading-relaxed text-muted-foreground">
          متجرك على Shopify أو YouCan؟ تربطو كما هو، وطلباته تنزل مباشرة في لوحتك — بلا ما تبدّل متجرك.
        </p>
      </div>
    </section>
  );
}