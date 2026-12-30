"use client";

import { useActionState, type FormEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  purgeGlobalAuditLogsAction,
  type GlobalPurgeAuditState,
} from "@/app/dashboard/audit/actions";
import { formatInstant } from "@/lib/dates/format-panel-date";
import { formatCount } from "@/lib/labels/plural";

const initialState: GlobalPurgeAuditState = { success: false, message: null };

interface GlobalAuditRetentionProps {
  stats: {
    total: number;
    olderThan90: number;
    olderThan180: number;
    olderThan365: number;
    oldestLogAt: string | null;
  } | null;
}

export function GlobalAuditRetention({ stats }: GlobalAuditRetentionProps) {
  const [state, formAction, isPending] = useActionState(purgeGlobalAuditLogsAction, initialState);

  const { confirmSubmit, confirmDialog } = useConfirmDialog();

  function confirmOptions(data: FormData) {
    const days = Number(data.get("days"));
    // Las estadísticas cuentan TODOS los registros anteriores al plazo, incluidos
    // los generales (sin liga), que el borrado conserva: es un máximo, no el número exacto.
    const olderThan =
      days === 90 ? stats?.olderThan90 : days === 180 ? stats?.olderThan180 : stats?.olderThan365;
    const countLine =
      typeof olderThan === "number"
        ? ` Hay hasta ${formatCount(olderThan, "registro anterior", "registros anteriores")} a ese plazo; el número exacto puede ser menor porque los registros generales no se borran.`
        : "";
    return {
      message: `¿Eliminar de forma permanente los registros de auditoría de liga anteriores a ${days} días?${countLine}\n\nEsta acción no se puede deshacer y queda auditada.`,
      confirmLabel: "Borrar registros antiguos",
    };
  }

  // Pide confirmación antes de enviar; si se cancela no se envía nada.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    void confirmSubmit(event, confirmOptions);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Borrar registros antiguos</CardTitle>
        <p className="mt-1 text-xs text-gray-600">
          Solo se borran registros de ligas; los registros generales se conservan. Cada borrado
          queda en la auditoría.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {stats ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-gray-200 bg-white p-3">
              <span className="block text-xs font-medium text-gray-600">Registros totales</span>
              <span className="mt-1 block font-display text-2xl font-semibold tabular-nums text-gray-900">
                {stats.total.toLocaleString("es-MX")}
              </span>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-3">
              <span className="block text-xs font-medium text-gray-600">Más de 90 días</span>
              <span className="mt-1 block font-display text-2xl font-semibold tabular-nums text-gray-900">
                {stats.olderThan90.toLocaleString("es-MX")}
              </span>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-3">
              <span className="block text-xs font-medium text-gray-600">Más de 180 días</span>
              <span className="mt-1 block font-display text-2xl font-semibold tabular-nums text-gray-900">
                {stats.olderThan180.toLocaleString("es-MX")}
              </span>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-3">
              <span className="block text-xs font-medium text-gray-600">Más de 365 días</span>
              <span className="mt-1 block font-display text-2xl font-semibold tabular-nums text-gray-900">
                {stats.olderThan365.toLocaleString("es-MX")}
              </span>
            </div>
            {stats.oldestLogAt ? (
              <p className="col-span-2 text-xs text-gray-500 sm:col-span-4">
                Registro más antiguo:{" "}
                {formatInstant(stats.oldestLogAt, { dateStyle: "medium" })}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-gray-600">
            No fue posible cargar las estadísticas de auditoría.
          </p>
        )}

        <form action={formAction} onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="global-audit-retention-days"
              className="mb-1 block text-xs font-medium text-gray-600"
            >
              Borrar registros de más de
            </label>
            <select
              id="global-audit-retention-days"
              name="days"
              defaultValue="365"
              className="min-h-11 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 md:min-h-0"
            >
              <option value="90">90 días</option>
              <option value="180">180 días</option>
              <option value="365">365 días</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="min-h-11 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-red-800 disabled:opacity-50 md:min-h-0"
          >
            {isPending ? "Borrando…" : "Borrar registros antiguos"}
          </button>
          {state.message ? (
            <span
              role="status"
              className={`text-xs ${state.success ? "text-emerald-700" : "text-red-600"}`}
            >
              {state.message}
            </span>
          ) : null}
        </form>
        {confirmDialog}
      </CardContent>
    </Card>
  );
}
