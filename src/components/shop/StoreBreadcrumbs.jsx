import { Link } from "@tanstack/react-router";
import { lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// مسار التنقل داخل المتجر: الرئيسية ثم الأقسام حتى الصفحة الحالية.
// كل عنصر له `to` يصبح رابطاً، والعنصر الأخير بلا رابط.
export default function StoreBreadcrumbs({ store, theme, t, items = [] }) {
  const look = lookFor(theme);

  return (
    <nav
      aria-label={t("breadcrumbs")}
      className={cn("flex flex-wrap items-center gap-2 text-[11.5px] leading-none", look.muted)}
    >
      <Link
        to="/shop/$slug"
        params={{ slug: store.slug }}
        className="font-semibold transition-opacity hover:opacity-70"
      >
        {t("home")}
      </Link>

      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex items-center gap-2">
          <span aria-hidden="true" className="h-3 w-px bg-current opacity-30" />
          {item.to ? (
            <Link
              to={item.to}
              params={item.params}
              className="font-semibold transition-opacity hover:opacity-70"
            >
              {item.label}
            </Link>
          ) : (
            <span aria-current="page" className={cn("max-w-[240px] truncate font-medium", look.ink)}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}