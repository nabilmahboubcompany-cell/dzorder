import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Search, X } from "lucide-react";
import { getPublicStore } from "@/lib/public-fns";
import StoreHeader from "@/components/shop/StoreHeader";
import StoreFooter from "@/components/shop/StoreFooter";
import StoreListing from "@/components/shop/StoreListing";
import { storeDir, storeT } from "@/lib/storefront-i18n";
import { lookFor, resolveStoreTheme, themeStyle } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/shop/$slug/search")({
  validateSearch: (search) => ({ q: typeof search.q === "string" ? search.q : undefined }),
  loader: ({ params }) => getPublicStore({ data: { slug: params.slug } }),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `بحث — ${loaderData.store.name}` : "بحث" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StoreSearchPage,
});

function StoreSearchPage() {
  const data = Route.useLoaderData();
  const { q } = Route.useSearch();
  const navigate = useNavigate();
  const [term, setTerm] = useState(q || "");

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

  const { store, products } = data;
  const theme = resolveStoreTheme(store);
  const look = lookFor(theme);
  const t = storeT(store);
  const query = (q || "").trim().toLowerCase();
  const results = query
    ? products.filter((product) =>
        `${product.name} ${product.short_description} ${product.category_name}`.toLowerCase().includes(query),
      )
    : [];

  const submit = (event) => {
    event.preventDefault();
    navigate({ to: "/shop/$slug/search", params: { slug: store.slug }, search: { q: term.trim() || undefined } });
  };

  return (
    <div className="min-h-screen" dir={storeDir(store)} style={themeStyle(theme)}>
      <StoreHeader store={store} />

      <div className="container-page py-8">
        <Link
          to="/shop/$slug"
          params={{ slug: store.slug }}
          className={cn("mb-5 inline-flex items-center gap-1.5 text-xs font-medium hover:opacity-70", look.muted)}
        >
          <ArrowRight className="h-3.5 w-3.5" /> {store.name}
        </Link>

        <form onSubmit={submit} className="relative max-w-lg">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black/35" />
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder={t("search_placeholder")}
            autoFocus
            className={cn(
              "w-full border border-black/10 bg-white py-3 pe-10 ps-9 text-[13px] outline-none transition-colors focus:border-black/30",
              look.chip,
            )}
          />
          {term ? (
            <button
              type="button"
              onClick={() => setTerm("")}
              aria-label={t("remove")}
              className="absolute end-2.5 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full bg-black/5 text-black/50 hover:bg-black/10"
            >
              <X className="h-3 w-3" />
            </button>
          ) : null}
        </form>

        {query ? (
          <StoreListing
            store={store}
            theme={theme}
            t={t}
            products={results}
            title={`${t("search_results")} — ${q}`}
            description={t("products_found").replace("{x}", results.length)}
          />
        ) : (
          <p className={cn("mt-6 text-[13px]", look.muted)}>{t("search_hint")}</p>
        )}
      </div>

      <StoreFooter store={store} />
    </div>
  );
}