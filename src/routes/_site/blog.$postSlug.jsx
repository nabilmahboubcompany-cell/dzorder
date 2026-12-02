import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import Breadcrumbs from "@/components/ds/Breadcrumbs";
import { formatPostDate, getPost, getRelated } from "@/lib/blog-posts";

export const Route = createFileRoute("/_site/blog/$postSlug")({
  loader: ({ params }) => {
    const post = getPost(params.postSlug);
    if (!post) throw notFound();
    return { post, related: getRelated(params.postSlug) };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.post?.title ?? "مقال"} — مدونة DzOrder` },
      { name: "description", content: loaderData?.post?.excerpt ?? "" },
      { property: "og:title", content: loaderData?.post?.title ?? "مدونة DzOrder" },
      { property: "og:type", content: "article" },
    ],
  }),
  component: BlogPostPage,
});

function BlogPostPage() {
  const { post, related } = Route.useLoaderData();

  return (
    <article className="container-page max-w-3xl py-10 sm:py-14">
      <Breadcrumbs items={[{ label: "الرئيسية", to: "/" }, { label: "المدونة", to: "/blog" }, { label: post.category }]} />

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-semibold text-brand-700">{post.category}</span>
          <time dateTime={post.date}>{formatPostDate(post.date)}</time>
          <span>·</span>
          <span>{post.readingMinutes} دقائق قراءة</span>
        </div>
        <h1 className="mt-4 font-display text-[clamp(1.6rem,1.25rem+1.5vw,2.3rem)] font-bold leading-tight text-foreground">
          {post.title}
        </h1>
        <p className="mt-3 text-[14.5px] leading-relaxed text-muted-foreground">{post.excerpt}</p>
      </header>

      <div className="mt-8 space-y-5 border-t border-border pt-8">
        {post.body.map((block, index) => {
          if (block.type === "h2") {
            return (
              <h2 key={index} className="pt-2 font-display text-[18px] font-semibold text-foreground">
                {block.text}
              </h2>
            );
          }
          if (block.type === "ul") {
            return (
              <ul key={index} className="space-y-2">
                {block.items.map((item) => (
                  <li key={item} className="flex gap-2 text-[14px] leading-relaxed text-foreground/85">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            );
          }
          return (
            <p key={index} className="text-[14px] leading-[1.95] text-foreground/85">
              {block.text}
            </p>
          );
        })}
      </div>

      <div className="mt-10 rounded-[12px] border border-border bg-card p-5 sm:p-6">
        <p className="font-display text-[16px] font-semibold text-foreground">طبّق هذا داخل DzOrder</p>
        <p className="mt-1.5 text-[13px] text-muted-foreground">طلبات، مخزون، توصيل ومالية في لوحة واحدة. تجربة 7 أيام بلا بطاقة.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to="/register"
            className="inline-flex h-10 items-center rounded-[10px] bg-primary px-4 text-[13.5px] font-semibold text-primary-foreground hover:bg-brand-600"
          >
            ابدأ مجاناً
          </Link>
          <Link
            to="/pricing"
            className="inline-flex h-10 items-center rounded-[10px] border border-input bg-card px-4 text-[13.5px] font-semibold text-foreground hover:bg-paper-2"
          >
            الأسعار
          </Link>
        </div>
      </div>

      {related.length ? (
        <section className="mt-12">
          <h2 className="font-display text-[17px] font-semibold text-foreground">مقالات أخرى</h2>
          <div className="mt-4 space-y-2.5">
            {related.map((item) => (
              <Link
                key={item.slug}
                to="/blog/$postSlug"
                params={{ postSlug: item.slug }}
                className="group flex items-center justify-between gap-3 rounded-[10px] border border-border bg-card px-4 py-3 hover:border-line-strong"
              >
                <span className="text-[13.5px] font-medium text-foreground group-hover:text-primary">{item.title}</span>
                <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}