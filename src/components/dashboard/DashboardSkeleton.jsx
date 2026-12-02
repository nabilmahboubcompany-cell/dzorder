function Block({ className }) {
  return <div className={`shimmer rounded-lg border border-border ${className}`} />;
}

/** Layout-shaped loading state: no white screen, no layout jump. */
export default function DashboardSkeleton() {
  return (
    <div className="animate-fade-up" aria-busy="true" aria-live="polite">
      <div className="mb-7 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Block className="h-7 w-52" />
          <Block className="mt-2 h-3.5 w-72" />
        </div>
        <Block className="h-10 w-64" />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <Block key={index} className="h-[122px]" />
        ))}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <Block className="h-[320px] lg:col-span-8" />
        <Block className="h-[320px] lg:col-span-4" />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <Block className="h-[260px] lg:col-span-4" />
        <Block className="h-[260px] lg:col-span-4" />
        <Block className="h-[260px] lg:col-span-4" />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <Block className="h-[300px] lg:col-span-8" />
        <Block className="h-[300px] lg:col-span-4" />
      </div>
    </div>
  );
}