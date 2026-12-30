"use client";

import { useActionState, type FormEvent } from "react";
import { purgeAuditLogsAction, type PurgeAuditState } from "@/app/dashboard/leagues/[slug]/audit/actions";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";

const initialState: PurgeAuditState = { success: false, message: null };

export function AuditRetentionForm({ leagueSlug }: { leagueSlug: string }) {
  const [state, formAction, isPending] = useActionState(
    purgeAuditLogsAction.bind(null, leagueSlug),
    initialState
  );

  const { confirmSubmit, confirmDialog } = useConfirmDialog();

  // Pide confirmación antes de enviar; si se cancela no se envía nada.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    void confirmSubmit(event, (data) => ({
      message: `¿Eliminar de forma permanente los registros de auditoría de esta liga anteriores a ${Number(data.get("days"))} días?\n\nEsta acción no se puede deshacer y queda auditada.`,
      confirmLabel: "Borrar registros antiguos",
    }));
  }

  return (
    <>
      <form
        action={formAction}
        onSubmit={handleSubmit}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4"
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="audit-retention-days" className="text-xs font-medium text-gray-600">
            Borrar registros de más de
          </label>
          <select
            id="audit-retention-days"
            name="days"
            defaultValue="180"
            disabled={isPending}
            className="min-h-11 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm md:min-h-0 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          >
            <option value="90">90 días</option>
            <option value="180">180 días</option>
            <option value="365">365 días</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-red-800 md:min-h-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
        >
          {isPending ? "Borrando…" : "Borrar registros antiguos"}
        </button>
        {state.message ? (
          <p role="status" className={`w-full text-sm ${state.success ? "text-emerald-700" : "text-red-700"}`}>
            {state.message}
          </p>
        ) : null}
      </form>
      {confirmDialog}
    </>
  );
}
