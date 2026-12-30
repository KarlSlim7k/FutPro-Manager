"use client";

import { useActionState, useState, useTransition } from "react";
import { Calendar, Trash2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  saveRefereeAvailabilityAction,
  deleteRefereeAvailabilityAction,
} from "@/app/dashboard/matches/availability/actions";
import {
  REFEREE_AVAILABILITY_STATUS_LABELS,
  type RefereeAvailability,
} from "@/types/database";
import { formatCalendarDay } from "@/lib/dates/format-panel-date";
import { getMexicoToday } from "@/lib/dates/mexico-time";

interface LeagueOption {
  id: string;
  name: string;
}

interface RefereeAvailabilityManagerProps {
  leagues: LeagueOption[];
  availabilities: RefereeAvailability[];
}

function formatDate(dateStr: string) {
  try {
    // La disponibilidad es un día de calendario, no un instante.
    return formatCalendarDay(dateStr, { dateStyle: "full" });
  } catch {
    return dateStr;
  }
}

export function RefereeAvailabilityManager({
  leagues,
  availabilities,
}: RefereeAvailabilityManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [state, formAction, isPending] = useActionState(saveRefereeAvailabilityAction, {
    success: false,
    message: null,
  });
  const [isDeleting, startDeleteTransition] = useTransition();
  const { confirm, confirmDialog } = useConfirmDialog();

  const handleDelete = async (id: string) => {
    const confirmed = await confirm({
      message: "¿Deseas eliminar este registro de disponibilidad?",
      confirmLabel: "Eliminar",
    });
    if (!confirmed) return;
    startDeleteTransition(async () => {
      await deleteRefereeAvailabilityAction(id);
    });
  };

  if (leagues.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
            Mi disponibilidad arbitral
          </CardTitle>
          <p className="text-xs text-gray-600 mt-1">
            Indica los días u horarios en los que no podrás oficiar partidos para que la liga los considere en sus designaciones.
          </p>
        </div>
        <Button
          size="sm"
          className="h-11 shrink-0 sm:h-9"
          variant={showForm ? "secondary" : "primary"}
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? "Cancelar" : "Registrar fecha"}
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {showForm && (
          <form
            action={async (formData) => {
              await formAction(formData);
              setShowForm(false);
            }}
            className="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-3"
          >
            <h4 className="text-xs font-medium text-gray-600">
              Nuevo registro de disponibilidad
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="avail-league" className="block text-xs font-medium text-gray-700 mb-1">
                  Liga
                </label>
                <select
                  id="avail-league"
                  name="leagueId"
                  required
                  defaultValue={leagues[0]?.id ?? ""}
                  className="h-11 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm sm:h-9 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  {leagues.map((lg) => (
                    <option key={lg.id} value={lg.id}>
                      {lg.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="avail-date" className="block text-xs font-medium text-gray-700 mb-1">
                  Fecha
                </label>
                <input
                  id="avail-date"
                  type="date"
                  name="date"
                  required
                  min={getMexicoToday()}
                  className="h-11 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm sm:h-9 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="avail-status" className="block text-xs font-medium text-gray-700 mb-1">
                  Estado
                </label>
                <select
                  id="avail-status"
                  name="status"
                  defaultValue="unavailable"
                  className="h-11 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm sm:h-9 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="unavailable">No disponible</option>
                  <option value="tentative">Tentativo / por confirmar</option>
                  <option value="available">Disponible</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="avail-start" className="block text-xs font-medium text-gray-700 mb-1">
                  Hora inicio (opcional)
                </label>
                <input
                  id="avail-start"
                  type="time"
                  name="startTime"
                  className="h-11 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm sm:h-9 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="avail-end" className="block text-xs font-medium text-gray-700 mb-1">
                  Hora fin (opcional)
                </label>
                <input
                  id="avail-end"
                  type="time"
                  name="endTime"
                  className="h-11 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm sm:h-9 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="avail-notes" className="block text-xs font-medium text-gray-700 mb-1">
                  Motivo / Observaciones (opcional)
                </label>
                <input
                  id="avail-notes"
                  type="text"
                  name="notes"
                  placeholder="Ej. Viaje familiar, compromiso laboral"
                  className="h-11 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm sm:h-9 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <Button type="submit" size="sm" disabled={isPending} className="h-11 sm:h-9">
                {isPending ? "Guardando..." : "Guardar disponibilidad"}
              </Button>
            </div>
          </form>
        )}

        {state.message && (
          <p className={`text-xs ${state.success ? "text-emerald-700" : "text-rose-700"}`}>
            {state.message}
          </p>
        )}

        {availabilities.length === 0 ? (
          <p className="text-xs text-gray-600">
            No tienes fechas registradas. Estás considerado como disponible para todas las jornadas.
          </p>
        ) : (
          <div className="divide-y divide-gray-100 border rounded-lg overflow-hidden text-xs">
            {availabilities.map((item) => {
              const statusColor =
                item.status === "unavailable"
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : item.status === "tentative"
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200";

              return (
                <div key={item.id} className="flex items-center justify-between gap-3 p-3 bg-white">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-block font-medium text-gray-900 first-letter:uppercase">
                        {formatDate(item.date)}
                      </span>
                      <span className={`inline-block border px-2 py-0.5 rounded text-xs font-medium ${statusColor}`}>
                        {REFEREE_AVAILABILITY_STATUS_LABELS[item.status]}
                      </span>
                    </div>

                    {(item.start_time || item.end_time) && (
                      <p className="text-xs tabular-nums text-gray-600 flex items-center gap-1">
                        <Clock className="h-4 w-4 shrink-0" aria-hidden />
                        {item.start_time ? item.start_time.slice(0, 5) : "Inicio de día"} - {item.end_time ? item.end_time.slice(0, 5) : "Fin de día"}
                      </p>
                    )}

                    {item.notes && (
                      <p className="text-xs text-gray-600">Nota: {item.notes}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    disabled={isDeleting}
                    aria-label="Eliminar fecha"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-500 transition-colors duration-150 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
      {confirmDialog}
    </Card>
  );
}
