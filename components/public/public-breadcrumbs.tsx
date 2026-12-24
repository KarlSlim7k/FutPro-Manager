import Link from "next/link";
import { cn } from "@/lib/utils";

type BreadcrumbItem = { label: string; href?: string };

export function PublicBreadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-2 text-sm text-pub-soft">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <li key={i} className="flex items-center gap-2">
              {i > 0 && (
                <span aria-hidden="true" className="text-pub-muted">
                  /
                </span>
              )}
              {item.href ? (
                <Link
                  href={item.href}
                  aria-current={isLast ? "page" : undefined}
                  className={cn(
                    "pub-focus inline-flex min-h-11 items-center rounded transition-colors duration-150 hover:text-pub-ink sm:min-h-9",
                    isLast ? "font-medium text-pub-ink" : "hover:underline"
                  )}
                >
                  {item.label}
                </Link>
              ) : (
                <span className={cn(isLast ? "font-medium text-pub-ink" : "text-pub-soft")}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
