import type * as React from "react";
import { ChevronDown } from "lucide-react";

/**
 * Bajo `md` los filtros van plegados (abiertos si hay alguno aplicado). Desde
 * `md` se ven siempre; un navegador sin `::details-content` conserva el botón
 * "Filtros" para poder abrirlos.
 */
export function AuditFiltersDisclosure({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <details
      open={active}
      className="group rounded-xl border border-gray-200 bg-white md:[&::details-content]:[content-visibility:visible]"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl px-4 text-sm font-medium text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 md:supports-[selector(::details-content)]:hidden [&::-webkit-details-marker]:hidden">
        Filtros
        <ChevronDown className="h-4 w-4 text-gray-500 group-open:rotate-180" aria-hidden />
      </summary>
      {children}
    </details>
  );
}
