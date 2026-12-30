"use client";

import { useActionState, useId } from "react";
import {
  updatePlayerRegistrationStatusAction,
  deletePlayerRegistrationAction,
  type UpdateRosterActionState,
} from "@/app/dashboard/leagues/[slug]/teams/[teamSlug]/roster/actions";
import { Button } from "@/components/ui/button";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import { PLAYER_REGISTRATION_STATUS_LABELS } from "@/lib/labels/status-labels";
import {
  PLAYER_REGISTRATION_STATUS_VALUES,
  type PlayerRegistrationStatus,
} from "@/types/database";

interface RosterItemActionsProps {
  leagueSlug: string;
  teamSlug: string;
  registrationId: string;
  currentStatus: PlayerRegistrationStatus;
  currentJerseyNumber: number | null;
}

export function RosterItemActions({
  leagueSlug,
  teamSlug,
  registrationId,
  currentStatus,
  currentJerseyNumber,
}: RosterItemActionsProps) {
  const boundUpdate = updatePlayerRegistrationStatusAction.bind(null, leagueSlug, teamSlug);
  const [updateState, formUpdateAction, isUpdating] = useActionState<UpdateRosterActionState, FormData>(
    boundUpdate,
    { success: false, message: null }
  );

  const boundDelete = deletePlayerRegistrationAction.bind(null, leagueSlug, teamSlug);
  const [deleteState, formDeleteAction, isDeleting] = useActionState<UpdateRosterActionState, FormData>(
    boundDelete,
    { success: false, message: null }
  );

  const isPending = isUpdating || isDeleting;
  // La lista móvil y la tabla montan cada una su copia: los id no pueden repetirse
  const fieldId = useId();
  const { confirmSubmit, confirmDialog } = useConfirmDialog();

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap">
        <form action={formUpdateAction} className="flex flex-wrap items-center gap-1.5 xl:flex-nowrap">
          <input type="hidden" name="registrationId" value={registrationId} />
          <label htmlFor={`${fieldId}-status`} className="sr-only">
            Estado del registro
          </label>
          <select
            id={`${fieldId}-status`}
            name="status"
            defaultValue={currentStatus}
            disabled={isPending}
            className="min-h-11 rounded-lg border border-gray-300 px-2 py-1 text-xs md:min-h-9 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500"
          >
            {PLAYER_REGISTRATION_STATUS_VALUES.map((status) => (
              <option key={status} value={status}>
                {PLAYER_REGISTRATION_STATUS_LABELS[status]}
              </option>
            ))}
          </select>

          <label htmlFor={`${fieldId}-jersey`} className="sr-only">
            Dorsal
          </label>
          <input
            id={`${fieldId}-jersey`}
            type="number"
            name="jerseyNumber"
            min={0}
            max={99}
            defaultValue={currentJerseyNumber ?? ""}
            placeholder="#"
            disabled={isPending}
            className="min-h-11 w-14 rounded-lg border border-gray-300 px-2 py-1 text-center text-xs tabular-nums md:min-h-9 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500"
          />

          <Button type="submit" size="sm" disabled={isPending} className="h-11 md:h-9">
            {isUpdating ? "..." : "Actualizar"}
          </Button>
        </form>

        <form
          action={formDeleteAction}
          onSubmit={(event) =>
            void confirmSubmit(event, () => ({
              message: "¿Seguro que deseas remover a este jugador de la plantilla?",
              confirmLabel: "Dar de baja",
            }))
          }
        >
          <input type="hidden" name="registrationId" value={registrationId} />
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            disabled={isPending}
            className="h-11 text-red-600 hover:bg-red-50 hover:text-red-700 md:h-9"
          >
            {isDeleting ? "..." : "Baja"}
          </Button>
        </form>
      </div>

      {updateState.message ? (
        <p className={`text-xs ${updateState.success ? "text-emerald-700" : "text-red-600"}`}>
          {updateState.message}
        </p>
      ) : null}

      {deleteState.message ? (
        <p className={`text-xs ${deleteState.success ? "text-emerald-700" : "text-red-600"}`}>
          {deleteState.message}
        </p>
      ) : null}
      {confirmDialog}
    </div>
  );
}
