/** خلفية متحركة للواجهة الرئيسية: شبكة ثابتة + هالات لونية تنساب. */
export default function HeroMotion() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-x-0 top-0 h-[460px] opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(hsl(var(--border)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--border)) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "linear-gradient(to bottom, black, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, black, transparent)",
        }}
      />
      <div className="dz-drift absolute -top-44 end-[-12%] h-[480px] w-[640px] rounded-full bg-primary/[0.10] blur-[130px]" />
      <div className="dz-drift-slow absolute top-24 start-[-14%] h-[380px] w-[420px] rounded-full bg-chart-4/[0.08] blur-[120px]" />
      <div className="dz-float absolute bottom-10 end-[18%] h-24 w-24 rounded-full bg-primary/[0.07] blur-[40px]" />
    </div>
  );
}