import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, BookOpen } from "lucide-react";
import Field from "@/components/ds/Field";
import Tabs from "@/components/ds/Tabs";
import Pagination from "@/components/ds/Pagination";
import EmptyState from "@/components/ds/EmptyState";
import { CATEGORIES, POSTS, formatPostDate } from "@/lib/blog-posts";

const PER_PAGE = 6;

export const Route = createFileRoute("/_site/blog/")({
  head: () => ({
    meta: [
      { title: "مدونة DzOrder — أدلة عملية للبائع الجزائري" },
      { name: "description", content: "مقالات قصيرة وعملية عن الطلبات، التوصيل، المخزون، التسعير والتسويق في التجارة الإلكترونية الجزائرية." },
      { property: "og:title", content: "مدونة DzOrder" },
    ],
    links: [{ rel: "canonical", href: "https://dzorder.base44.app/blog" }],
  }),
  component: BlogListPage,
});

function BlogListPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("الكل");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const needle = query.trim();
    return POSTS.filter((post) => {
      const matchCategory = category === "الكل" || post.category === category;
      const matchQuery = !needle || `${post.title} ${post.excerpt}`.includes(needle);
      return matchCategory && matchQuery;
    });
  }, [query, category]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <div className="container-page py-12 sm:py-16">
      <header className="max-w-2xl">
        <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-primary">المدونة</p>
        <h1 className="mt-3 font-display text-[clamp(1.7rem,1.3rem+1.6vw,2.4rem)] font-bold leading-tight text-foreground">
          أدلة عملية للبائع الجزائري
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
          ما تعلمناه من آلاف الطلبات: أرقام واضحة، خطوات قصيرة، وقرارات تُطبَّق اليوم.
        </p>
      </header>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:max-w-xs">
          <Field type="search" placeholder="ابحث في المقالات" value={query} onChange={(next) => { setQuery(next); setPage(1); }} />
        </div>
        <p className="text-[12.5px] text-muted-foreground">{filtered.length} مقال</p>
      </div>

      <div className="mt-5">
        <Tabs
          value={category}
          onValueChange={(next) => { setCategory(next); setPage(1); }}
          items={CATEGORIES.map((item) => ({ value: item, label: item, content: null }))}
        />
      </div>

      {visible.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={BookOpen}
          title="لا توجد مقالات مطابقة"
          description="جرّب كلمة أبسط أو اختر تصنيفاً آخر."
        />
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((post) => (
            <Link
              key={post.slug}
              to="/blog/$postSlug"
              params={{ postSlug: post.slug }}
              className="group flex flex-col rounded-[12px] border border-border bg-card p-5 transition-colors hover:border-line-strong"
            >
              <div className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
                <span className="rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">{post.category}</span>
                <span>{post.readingMinutes} دقائق قراءة</span>
              </div>
              <h2 className="mt-3 font-display text-[16.5px] font-semibold leading-snug text-foreground group-hover:text-primary">
                {post.title}
              </h2>
              <p className="mt-2 flex-1 text-[13px] leading-relaxed text-muted-foreground">{post.excerpt}</p>
              <div className="mt-4 flex items-center justify-between text-[11.5px] text-muted-foreground">
                <time dateTime={post.date}>{formatPostDate(post.date)}</time>
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      )}

      <Pagination className="mt-8" page={current} pageCount={pageCount} onPageChange={setPage} />
    </div>
  );
}