import { createFileRoute, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { getPublicCategory } from "@/lib/public-fns";
import StoreHeader from "@/components/shop/StoreHeader";
import StoreFooter from "@/components/shop/StoreFooter";
import StoreListing from "@/components/shop/StoreListing";
import StoreBreadcrumbs from "@/components/shop/StoreBreadcrumbs";
import CategoryFilters from "@/components/shop/CategoryFilters";
import { storeDir, storeT } from "@/lib/storefront-i18n";
import { lookFor, resolveStoreTheme, themeStyle } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const SORTS = ["newest", "price_asc", "price_desc", "best"];

const CHIP =
  "shrink-0 border border-black/10 bg-white px-3.5 py-1.5 text-[11.5px] font-semibold text-black/60 transition-colors hover:border-black/25 hover:text-black/85";

export const Route = createFileRoute("/_site/shop/$slug/category/$categorySlug")({
  // كل معامل اختياري: الرابط القديم بلا معاملات يبقى يعمل كما هو.
  validateSearch: (search) => ({
    sort: SORTS.includes(search?.sort) ? search.sort : undefined,
    min: Number(search?.min) > 0 ? Math.round(Number(search.min)) : undefined,
    max: Number(search?.max) > 0 ? Math.round(Number(search.max)) : undefined,
    stock: search?.stock === "1" ? "1" : undefined,
  }),
  loaderDeps: ({ search }) => ({ sort: search.sort, min: search.min, max: search.max, stock: search.stock }),
  loader: ({ params, deps }) =>
    getPublicCategory({
      data: {
        slug: params.slug,
        categorySlug: params.categorySlug,
        sort: deps.sort || "newest",
        min_price: deps.min ?? null,
        max_price: deps.max ?? null,
        in_stock: deps.stock === "1",
      },
    }),
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData ? `${loaderData.category?.name || "قسم"} — ${loaderData.store.name}` : "قسم",
      },
      {
        name: "description",
        content: loaderData
          ? `تسوّق ${loaderData.category?.name || "أقسام المتجر"} من ${loaderData.store.name} مع التوصيل لكل الولايات والدفع عند الاستلام.`
          : "تسوّق أونلاين مع الدفع عند الاستلام.",
      },
    ],
  }),
  component: StoreCategoryPage,
});

function StoreCategoryPage() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  const { slug, categorySlug } = Route.useParams();
  const navigate = useNavigate();
  const busy = useRouterState({ select: (state) => state.status === "pending" });

  if (!data) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-black/85">المتجر غير متوفر</h1>
        <Link to="/" className="mt-6 inline-flex rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white">
          العودة للرئيسية
        </Link>
      </div>
    );
  }

  const { store, products, categories, category, price_range } = data;
  const theme = resolveStoreTheme(store);
  const look = lookFor(theme);
  const t = storeT(store);

  const go = (next) =>
    navigate({
      to: "/shop/$slug/category/$categorySlug",
      params: { slug, categorySlug },
      search: (prev) => ({ ...prev, ...next }),
      resetScroll: false,
    });

  return (
    <div className="min-h-screen" dir={storeDir(store)} style={themeStyle(theme)}>
      <StoreHeader store={store} />

      <div className="container-page py-6 sm:py-8">
        <StoreBreadcrumbs
          store={store}
          theme={theme}
          t={t}
          items={[{ label: category?.name || t("category") }]}
        />

        <nav
          aria-label={t("all_categories")}
          className="scrollbar-thin -mx-5 mt-4 flex gap-1.5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          <Link
            to="/shop/$slug"
            params={{ slug: store.slug }}
            className={cn(CHIP, look.chip, "inline-flex items-center")}
          >
            {t("all_products")}
          </Link>
          {categories
            .filter((item) => item.slug)
            .map((item) => {
              const active = item.slug === categorySlug;
              return (
                <Link
                  key={item.id}
                  to="/shop/$slug/category/$categorySlug"
                  params={{ slug: store.slug, categorySlug: item.slug }}
                  search={{}}
                  aria-current={active ? "page" : undefined}
                  className={cn(CHIP, look.chip, active && "border-transparent text-white hover:border-transparent hover:text-white")}
                  style={active ? { backgroundColor: "var(--shop-primary)" } : undefined}
                >
                  {item.name}
                </Link>
              );
            })}
        </nav>

        <StoreListing
          store={store}
          theme={theme}
          t={t}
          products={products}
          title={category?.name || t("category")}
          description={category?.description || t("products_found").replace("{x}", products.length)}
          sort={search.sort || "newest"}
          busy={busy}
          onSortChange={(value) => go({ sort: value === "newest" ? undefined : value })}
          filters={
            <CategoryFilters
              theme={theme}
              t={t}
              value={{ min: search.min, max: search.max, stock: search.stock === "1" }}
              priceRange={price_range}
              count={products.length}
              onChange={(next) =>
                go({
                  min: next.min || undefined,
                  max: next.max || undefined,
                  stock: next.stock ? "1" : undefined,
                })
              }
            />
          }
        />
      </div>

      <StoreFooter store={store} />
    </div>
  );
}