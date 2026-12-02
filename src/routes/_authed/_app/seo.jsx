import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Loader2, Package, Palette, LayoutTemplate } from "lucide-react";
import { getSeoWorkspace } from "@/lib/seo-fns";
import { PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import SeoCheckList from "@/components/seo/SeoCheckList";
import SeoProductTable from "@/components/seo/SeoProductTable";
import SeoScoreCard from "@/components/seo/SeoScoreCard";

export const Route = createFileRoute("/_authed/_app/seo")({
  component: SeoPage,
});

const QUICK_LINKS = [
  { to: "/products", label: "المنتجات والأوصاف", icon: Package },
  { to: "/landing", label: "صفحات الهبوط", icon: LayoutTemplate },
  { to: "/store", label: "بيانات المتجر", icon: Palette },
];

function SeoPage() {
  const fetchSeo = useServerFn(getSeoWorkspace);
  const { data, isLoading } = useQuery({ queryKey: ["seo-workspace"], queryFn: () => fetchSeo() });

  if (isLoading || !data) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  const storeUrl =
    typeof window !== "undefined" ? `${window.location.origin}/shop/${data.store.slug}` : `/shop/${data.store.slug}`;

  return (
    <div>
      <PageHeader
        title="مركز SEO للمتجر"
        description="ما يراه الزبون ومحرك البحث في متجرك: الوصف، الصور، التصنيفات، وعناوين الصفحات."
        action={
          <Button asChild variant="outline" className="gap-2 border-navy-200">
            <a href={`/shop/${data.store.slug}`} target="_blank" rel="noreferrer">
              <ExternalLink className="h-4 w-4" /> زيارة المتجر
            </a>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.5fr]">
        <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <SeoScoreCard score={data.score} stats={data.stats} storeUrl={storeUrl} />

          <Card className="border-navy-100 p-4">
            <p className="text-xs font-semibold text-navy-700">اختصارات</p>
            <div className="mt-2 space-y-1.5">
              {QUICK_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="flex items-center gap-2 rounded-lg border border-navy-100 px-3 py-2 text-[12px] font-medium text-navy-700 transition-colors hover:border-brand-300 hover:text-brand-700"
                >
                  <link.icon className="h-3.5 w-3.5" /> {link.label}
                </Link>
              ))}
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-navy-400">
              النتيجة تُحسب من بيانات متجرك الحقيقية فقط: الوصف، الصور، التصنيفات، وعناوين صفحات الهبوط.
            </p>
          </Card>
        </div>

        <div className="space-y-4">
          <SeoCheckList checks={data.checks} />
          <SeoProductTable products={data.products} storeSlug={data.store.slug} />
        </div>
      </div>
    </div>
  );
}