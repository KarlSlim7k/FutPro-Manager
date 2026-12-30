"use client";

import { useActionState, type FormEvent } from "react";
import { cleanupOrphanMediaAction, type CleanupMediaState } from "@/app/dashboard/leagues/[slug]/media/actions";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";

const initialState: CleanupMediaState = { success: false, message: null };

export function MediaCleanupForm({ leagueSlug }: { leagueSlug: string }) {
  const [state, formAction, isPending] = useActionState(
    cleanupOrphanMediaAction.bind(null, leagueSlug),
    initialState
  );

  const { confirmSubmit, confirmDialog } = useConfirmDialog();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    void confirmSubmit(event, () => ({
      message:
        "¿Borrar los archivos sin usar? Se eliminan de forma permanente los logos y fotos que ya no usa la liga, un equipo o un jugador. La galería no se toca.",
      confirmLabel: "Borrar archivos sin usar",
    }));
  }

  return (
    <>
      <form action={formAction} onSubmit={handleSubmit} className="space-y-2">
        <p className="text-sm text-gray-600">
          Borra los logos y fotos que ya no usa la liga, un equipo o un jugador y que tienen más de 24 horas. La galería no se toca.
        </p>
        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-gray-700 sm:min-h-9 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2"
        >
          {isPending ? "Borrando..." : "Borrar archivos sin usar"}
        </button>
        {state.message ? (
          <p className={`text-sm ${state.success ? "text-emerald-700" : "text-red-700"}`}>{state.message}</p>
        ) : null}
      </form>
      {confirmDialog}
    </>
  );
}
