import { Tabs as UITabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

/** items=[{ value, label, content }] */
export default function Tabs({ items = [], value, onValueChange, defaultValue, className }) {
  return (
    <UITabs
      value={value}
      onValueChange={onValueChange}
      defaultValue={defaultValue || items[0]?.value}
      className={cn("w-full", className)}
    >
      <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-[10px] bg-paper-2 p-1">
        {items.map((item) => (
          <TabsTrigger
            key={item.value}
            value={item.value}
            className="shrink-0 rounded-[8px] px-3 py-1.5 text-[12.5px] font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"
          >
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {items.map((item) => (
        <TabsContent key={item.value} value={item.value} className="mt-4 focus-visible:outline-none">
          {item.content}
        </TabsContent>
      ))}
    </UITabs>
  );
}