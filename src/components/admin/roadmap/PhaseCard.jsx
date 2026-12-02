function Block({ title, children }) {
  return (
    <div>
      <p className="text-[11.5px] font-semibold text-muted-foreground">{title}</p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Bullets({ items }) {
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item} className="flex gap-2 text-[12.5px] leading-6 text-foreground/85">
          <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-primary/60" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function PhaseCard({ phase }) {
  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex items-start gap-3">
          <span className="num grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-navy-900 text-[13px] font-semibold text-navy-50">
            {phase.number}
          </span>
          <div>
            <h3 className="font-display text-[16px] font-semibold leading-tight text-foreground">{phase.title}</h3>
            <p className="mt-1 text-[12.5px] leading-6 text-muted-foreground">{phase.goal}</p>
          </div>
        </div>
        <span className="rounded-full border border-line-strong px-2.5 py-1 text-[11px] font-medium text-foreground">
          النواة: {phase.core}
        </span>
      </div>

      <div className="grid gap-5 px-5 py-4 lg:grid-cols-2">
        <Block title="النطاق">
          <Bullets items={phase.scope} />
        </Block>
        <Block title="معايير القبول">
          <Bullets items={phase.acceptance} />
        </Block>
        <Block title="الاعتماديات">
          <Bullets items={phase.dependencies} />
        </Block>
        <Block title="المخاطر">
          <Bullets items={phase.risks} />
        </Block>
      </div>
    </section>
  );
}