"use client";

import { TextLink } from "@/components/ui/text-link";
import { AUDIT_ACTION_OPTIONS, AUDIT_ENTITY_TYPE_OPTIONS } from "@/lib/audit/audit-filters";
import { formatAuditActionOption, formatAuditEntityType } from "@/components/audit/audit-labels";
import { AuditFiltersDisclosure } from "@/components/audit/audit-filters-disclosure";

interface AuditLogFiltersProps {
  currentAction?: string;
  currentEntityType?: string;
  currentActorId?: string;
  currentFrom?: string;
  currentTo?: string;
  currentQuery?: string;
  slug: string;
}

export function AuditLogFilters({
  currentAction,
  currentEntityType,
  currentActorId,
  currentFrom,
  currentTo,
  currentQuery,
  slug,
}: AuditLogFiltersProps) {
  const hasFilters = Boolean(
    currentAction ||
      currentEntityType ||
      currentActorId ||
      currentFrom ||
      currentTo ||
      currentQuery
  );

  return (
    <AuditFiltersDisclosure active={hasFilters}>
      <form
        method="GET"
        action={`/dashboard/leagues/${slug}/audit`}
        className="flex flex-wrap gap-3 p-4"
      >
        <div className="flex w-full flex-col gap-1 sm:w-auto">
          <label htmlFor="audit-action" className="text-xs font-medium text-gray-600">
            Acción
          </label>
          <select
            id="audit-action"
            name="action"
            defaultValue={currentAction ?? ""}
            className="min-h-11 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm md:min-h-0 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          >
            <option value="">Todas</option>
            {AUDIT_ACTION_OPTIONS.map((action) => (
              <option key={action} value={action}>
                {formatAuditActionOption(action)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex w-full flex-col gap-1 sm:w-auto">
          <label htmlFor="audit-entity-type" className="text-xs font-medium text-gray-600">
            Tipo de entidad
          </label>
          <select
            id="audit-entity-type"
            name="entityType"
            defaultValue={currentEntityType ?? ""}
            className="min-h-11 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm md:min-h-0 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          >
            <option value="">Todos</option>
            {AUDIT_ENTITY_TYPE_OPTIONS.map((entityType) => (
              <option key={entityType} value={entityType}>
                {formatAuditEntityType(entityType)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex w-full flex-col gap-1 sm:w-auto">
          <label htmlFor="audit-actor-id" className="text-xs font-medium text-gray-600">
            ID de usuario
          </label>
          <input
            id="audit-actor-id"
            name="actorId"
            type="text"
            defaultValue={currentActorId ?? ""}
            placeholder="ID de usuario"
            className="min-h-11 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm md:min-h-0 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>

        <div className="flex w-full flex-col gap-1 sm:w-auto">
          <label htmlFor="audit-from" className="text-xs font-medium text-gray-600">
            Desde
          </label>
          <input
            id="audit-from"
            name="from"
            type="date"
            defaultValue={currentFrom ?? ""}
            className="min-h-11 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm md:min-h-0 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>

        <div className="flex w-full flex-col gap-1 sm:w-auto">
          <label htmlFor="audit-to" className="text-xs font-medium text-gray-600">
            Hasta
          </label>
          <input
            id="audit-to"
            name="to"
            type="date"
            defaultValue={currentTo ?? ""}
            className="min-h-11 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm md:min-h-0 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>

        <div className="flex w-full flex-col gap-1 sm:w-auto">
          <label htmlFor="audit-query" className="text-xs font-medium text-gray-600">
            Buscar
          </label>
          <input
            id="audit-query"
            name="q"
            type="search"
            defaultValue={currentQuery ?? ""}
            placeholder="Acción, entidad o detalle"
            className="min-h-11 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm md:min-h-0 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>

        <div className="flex items-end gap-3">
          <button
            type="submit"
            className="min-h-11 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-emerald-800 md:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
          >
            Filtrar
          </button>
          <TextLink href={`/dashboard/leagues/${slug}/audit`} variant="muted" className="min-h-11 md:min-h-0">
            Limpiar filtros
          </TextLink>
        </div>
      </form>
    </AuditFiltersDisclosure>
  );
}
