import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plug, Upload } from "lucide-react";
import { listApps } from "@/lib/apps-fns";
import { PageHeader, Panel } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import AppCard from "@/components/apps/AppCard";

export const Route = createFileRoute("/_authed/_app/apps")({
  component: AppsPage,
});

function AppsPage() {
  const fetchApps = useServerFn(listApps);
  const { data = [], isLoading } = useQuery({ queryKey: ["apps"], queryFn: () => fetchApps() });

  return (
    <div>
      <PageHeader
        title="التطبيقات"
        description="سوق داخلي يربط متجرك بـ Shopify وWooCommerce وYouCan وGoogle Sheets، مع صلاحيات واضحة وسجل لكل مزامنة"
        action={
          <Button asChild variant="outline" className="gap-2">
            <Link to="/import"><Upload className="h-4 w-4" /> استيراد من ملف</Link>
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {data.map((app) => <AppCard key={app.key} app={app} />)}
        </div>
      )}

      <Panel className="mt-4 p-4">
        <p className="flex items-center gap-2 text-[12.5px] font-semibold"><Plug className="h-4 w-4" /> كيف تعمل المزامنة؟</p>
        <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
          كل مزامنة تقرأ كتالوج المنتجات من التطبيق وتطابقها بالاسم أو SKU: تنشئ الجديد وتحدّث السعر والمخزون للمطابق.
          لا تُحذف أي منتجات من متجرك. كل تشغيل يُسجَّل في سجل التكاملات مع المدة والسبب.
        </p>
      </Panel>
    </div>
  );
}