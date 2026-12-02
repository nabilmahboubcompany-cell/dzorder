import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/** items=[{ label, onSelect, icon?, tone?: 'danger', separatorBefore?: true }] */
export default function Dropdown({ trigger, items = [], label, align = "end", className }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} className={cn("min-w-[180px]", className)}>
        {label ? <DropdownMenuLabel className="text-[11.5px] text-muted-foreground">{label}</DropdownMenuLabel> : null}
        {items.map((item, index) => {
          const Icon = item.icon;
          return (
            <div key={item.label}>
              {item.separatorBefore || (label && index === 0) ? <DropdownMenuSeparator /> : null}
              <DropdownMenuItem
                onSelect={item.onSelect}
                className={cn(
                  "gap-2 text-[13px]",
                  item.tone === "danger" && "text-danger-700 focus:bg-danger-50 focus:text-danger-700",
                )}
              >
                {Icon ? <Icon className="h-4 w-4" strokeWidth={1.8} /> : null}
                {item.label}
              </DropdownMenuItem>
            </div>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}