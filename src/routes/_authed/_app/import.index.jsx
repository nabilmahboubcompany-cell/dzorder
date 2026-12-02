import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { History } from "lucide-react";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import ImportWizard from "@/components/import/ImportWizard";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/import/")({
  component: ImportPage,
});

const TABS = [
  { value: "products", label: "استيراد منتجات" },
  { value: "customers", label: "استيراد زبائن" },
  { value: "orders", label: "استيراد طلبات" },
];

function ImportPage() {
  const [type, setType] = useState("products");

  return (
    <div>
      <PageHeader
        title="مركز الاستيراد"
        description="استورد من Shopify أو WooCommerce أو YouCan عبر رابط API أو ملف، مع ربط الأعمدة ومعاينة قبل التأكيد"
        action={
          <Button asChild variant="outline" className="gap-2">
            <Link to="/imports"><History className="h-4 w-4" /> سجل العمليات</Link>
          </Button>
        }
      />

      <div className="mb-4 inline-flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setType(tab.value)}
            className={cn(
              "rounded-md px-3.5 py-2 text-[12px] font-semibold transition-colors",
              type === tab.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-paper-2 hover:text-foreground",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <ImportWizard key={type} type={type} />
    </div>
  );
}