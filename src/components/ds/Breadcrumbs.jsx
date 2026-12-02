import { Link } from "@tanstack/react-router";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

/** items=[{ label, to?, params? }] — العنصر الأخير بلا رابط */
export default function Breadcrumbs({ items = [] }) {
  return (
    <Breadcrumb>
      <BreadcrumbList className="text-[12px]">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <span key={`${item.label}-${index}`} className="contents">
              <BreadcrumbItem>
                {last || !item.to ? (
                  <BreadcrumbPage className="font-semibold text-foreground">{item.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link to={item.to} params={item.params} className="text-muted-foreground hover:text-foreground">
                      {item.label}
                    </Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {last ? null : <BreadcrumbSeparator className="text-line-strong" />}
            </span>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}