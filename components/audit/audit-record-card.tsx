import type * as React from "react";
import { ChevronDown } from "lucide-react";
import { AuditActionBadge } from "@/components/audit/audit-action-badge";

interface AuditRecordCardProps {
  action: string;
  date: string;
  /** Línea "Usuario · Entidad". */
  summary: string;
  /** Lo que se ve al abrir "Ver detalles"; sin contenido no hay desplegable. */
  children?: React.ReactNode;
}

/** Registro de auditoría en móvil: compacto, con los detalles cerrados. */
export function AuditRecordCard({ action, date, summary, children }: AuditRecordCardProps) {
  return (
    <li className="rounded-xl border border-gray-200 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0">
          <AuditActionBadge action={action} />
        </div>
        <p className="shrink-0 py-1 text-xs tabular-nums text-gray-500">{date}</p>
      </div>
      <p className="mt-1 break-words text-xs text-gray-600">{summary}</p>
      {children ? (
        // El margen negativo mantiene 44 px de área táctil sin alargar la tarjeta.
        <details className="group -mb-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-lg text-xs font-medium text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 [&::-webkit-details-marker]:hidden">
            Ver detalles
            <ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-1 pb-3 text-gray-700">{children}</div>
        </details>
      ) : null}
    </li>
  );
}
