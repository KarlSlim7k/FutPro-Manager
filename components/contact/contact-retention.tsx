"use client";

import { useActionState, type FormEvent } from "react";
import {
  purgeContactMessagesAction,
  type PurgeContactMessagesState,
} from "@/app/dashboard/contact-messages/actions";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatCount } from "@/lib/labels/plural";

const initialState: PurgeContactMessagesState = { success: false, message: null };

interface ContactRetentionProps {
  stats: { total: number; last30Days: number } | null;
}

export function ContactRetention({ stats }: ContactRetentionProps) {
  const [state, formAction, isPending] = useActionState(purgeContactMessagesAction, initialState);

  const { confirmSubmit, confirmDialog } = useConfirmDialog();

  function confirmOptions(data: FormData) {
    const days = Number(data.get("days"));
    // Solo hay total y últimos 30 días: no se sabe cuántos son anteriores al plazo.
    const context = stats
      ? ` Hay ${formatCount(stats.total, "mensaje", "mensajes")} en total; no se sabe cuántos son anteriores a ese plazo.`
      : "";
    return {
      message: `¿Eliminar de forma permanente los mensajes de contacto anteriores a ${days} días?${context}\n\nEsta acción no se puede deshacer y queda auditada.`,
      confirmLabel: "Borrar mensajes",
    };
  }

  // Pide confirmación antes de enviar; si se cancela no se envía nada.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    void confirmSubmit(event, confirmOptions);
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-xs sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h3 className="text-sm font-semibold text-gray-900">Borrar mensajes antiguos</h3>
        {stats ? (
          <p className="mt-0.5 text-xs tabular-nums text-gray-600">
            {formatCount(stats.total, "mensaje", "mensajes")} en total ·{" "}
            {stats.last30Days.toLocaleString("es-MX")} en los últimos 30 días. Cada borrado queda
            en la auditoría.
          </p>
        ) : (
          <p className="mt-0.5 text-xs text-gray-600">
            No se pudieron cargar las estadísticas
          </p>
        )}
      </div>
      <form action={formAction} onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2">
        <div>
          <label htmlFor="contact-retention-days" className="mb-1 block text-xs font-medium text-gray-600">
            Borrar mensajes de más de
          </label>
          <select
            id="contact-retention-days"
            name="days"
            defaultValue="365"
            className="min-h-11 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 md:min-h-0"
          >
            <option value="90">90 días</option>
            <option value="180">180 días</option>
            <option value="365">365 días</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 transition-colors duration-150 hover:bg-red-100 disabled:opacity-50 md:min-h-0"
        >
          {isPending ? "Borrando…" : "Borrar mensajes"}
        </button>
        {state.message ? (
          <span role="status" className={`text-xs ${state.success ? "text-emerald-700" : "text-red-600"}`}>
            {state.message}
          </span>
        ) : null}
      </form>
      {confirmDialog}
    </div>
  );
}
