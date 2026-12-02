import { cn } from "@/lib/utils";

export default function Skeleton({ className }) {
  return <div className={cn("shimmer h-4 w-full rounded-md bg-paper-3", className)} aria-hidden="true" />;
}

export function SkeletonText({ lines = 3, className }) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className={cn("h-3.5", index === lines - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}