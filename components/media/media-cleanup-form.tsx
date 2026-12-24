"use client";

import { useActionState } from "react";
import { cleanupOrphanMediaAction, type CleanupMediaState } from "@/app/dashboard/leagues/[slug]/media/actions";

const initialState: CleanupMediaState = { success: false, message: null };

export function MediaCleanupForm({ leagueSlug }: { leagueSlug: string }) {
  const [state, formAction, isPending] = useActionState(
    cleanupOrphanMediaAction.bind(null, leagueSlug),
    initialState
  );

  return (
    <form action={formAction} className="space-y-2">
      <p className="text-sm text-gray-600">
        Borra los logos y fotos que ya no usa la liga, un equipo o un jugador y que tienen más de 24 horas. La galería no se toca.
      </p>
      <button
        type="submit"
        disabled={isPending}
        onClick={(event) => {
          const confirmed = window.confirm(
            "¿Borrar los archivos sin usar? Se eliminan de forma permanente los logos y fotos que ya no usa la liga, un equipo o un jugador. La galería no se toca."
          );
          if (!confirmed) event.preventDefault();
        }}
        className="min-h-11 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-gray-700 sm:min-h-9 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2"
      >
        {isPending ? "Borrando..." : "Borrar archivos sin usar"}
      </button>
      {state.message ? (
        <p className={`text-sm ${state.success ? "text-emerald-700" : "text-red-700"}`}>{state.message}</p>
      ) : null}
    </form>
  );
}
