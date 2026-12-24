import Link from "next/link";

export const AUDIT_PAGE_SIZE = 50;
/** La búsqueda de texto se aplica en memoria sobre, como máximo, estos registros. */
export const AUDIT_SEARCH_LIMIT = 1000;

/** `page` de la URL: entero mayor o igual a 1; cualquier otra cosa es la primera página. */
export function parseAuditPage(value: string | string[] | undefined): number {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page * AUDIT_PAGE_SIZE) ? page : 1;
}

/** Enlace a otra página conservando los filtros. La primera no lleva `page`. */
export function buildAuditPageHref(
  basePath: string,
  filters: Record<string, string | undefined>,
  page: number
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

const linkClassName =
  "inline-flex min-h-11 items-center rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition-colors duration-150 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2";

interface AuditPaginationProps {
  basePath: string;
  filters: Record<string, string | undefined>;
  page: number;
  total: number;
}

export function AuditPagination({ basePath, filters, page, total }: AuditPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE));
  if (totalPages === 1) return null;

  return (
    <nav aria-label="Páginas de auditoría" className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
      <div>
        {page > 1 ? (
          <Link href={buildAuditPageHref(basePath, filters, page - 1)} className={linkClassName}>
            Anterior
          </Link>
        ) : null}
      </div>
      <p className="text-sm tabular-nums text-gray-600">
        Página {page.toLocaleString("es-MX")} de {totalPages.toLocaleString("es-MX")}
      </p>
      <div className="justify-self-end">
        {page < totalPages ? (
          <Link href={buildAuditPageHref(basePath, filters, page + 1)} className={linkClassName}>
            Siguiente
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
