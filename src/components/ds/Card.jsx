import { cn } from "@/lib/utils";

export default function Card({ className, children, as: Tag = "div", ...props }) {
  return (
    <Tag className={cn("rounded-[12px] border border-border bg-card shadow-sm", className)} {...props}>
      {children}
    </Tag>
  );
}

export function CardHeader({ title, description, action, className }) {
  return (
    <div className={cn("flex items-start justify-between gap-3 border-b border-border px-4 py-3.5", className)}>
      <div className="min-w-0">
        <h3 className="font-display text-[15px] font-semibold leading-tight text-foreground">{title}</h3>
        {description ? <p className="mt-0.5 text-[12px] text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function CardBody({ className, children }) {
  return <div className={cn("p-4", className)}>{children}</div>;
}

export function CardFooter({ className, children }) {
  return <div className={cn("border-t border-border px-4 py-3", className)}>{children}</div>;
}