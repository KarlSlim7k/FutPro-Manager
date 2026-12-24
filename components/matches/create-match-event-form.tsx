"use client";

import { useActionState, useState, type ReactNode } from "react";
import { unstable_rethrow } from "next/navigation";
import { ArrowLeftRight, Check, Volleyball } from "lucide-react";
import { createMatchEventAction } from "@/app/dashboard/leagues/[slug]/matches/[matchId]/events/actions";
import { CardChip } from "@/components/matches/card-chip";
import { getMatchEventTypeLabel } from "@/components/matches/match-event-type-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CreateMatchEventActionState } from "@/lib/matches/save-match-event";
import { queueEvent } from "@/lib/offline/offline-queue";
import { QUEUED_MESSAGE, QUEUE_FAILED_MESSAGE, submitOrQueue } from "@/lib/offline/submit-or-queue";
import { MATCH_EVENT_TYPE_VALUES, type MatchEventType } from "@/types/database";

type FormState = CreateMatchEventActionState & { queuedMessage?: string };

interface CreateMatchEventFormProps {
  userId: string;
  leagueSlug: string;
  matchId: string;
  isMatchCancelled: boolean;
  homeTeam: { id: string; name: string };
  awayTeam: { id: string; name: string };
  allowedTeamIds?: string[];
  players: Array<{
    id: string;
    full_name: string;
    preferred_position: string | null;
    team_id: string;
    isEligible?: boolean;
    eligibilityReason?: string;
    eligibilityWarning?: string;
  }>;
}

export function CreateMatchEventForm({
  userId,
  leagueSlug,
  matchId,
  isMatchCancelled,
  homeTeam,
  awayTeam,
  allowedTeamIds,
  players,
}: CreateMatchEventFormProps) {
  const selectableTeams = [homeTeam, awayTeam].filter(
    (t) => !allowedTeamIds || allowedTeamIds.length === 0 || allowedTeamIds.includes(t.id)
  );
  const defaultTeamId = selectableTeams.length === 1 ? selectableTeams[0].id : "";

  const [selectedEventType, setSelectedEventType] = useState<string>("");
  const [selectedTeamId, setSelectedTeamId] = useState<string>(defaultTeamId);
  const [minute, setMinute] = useState<string>("");

  const initialState: FormState = {
    values: {
      team_id: defaultTeamId,
      player_id: "",
      event_type: "",
      minute: "",
      notes: "",
    },
    fieldErrors: {},
    formError: null,
  };

  const submitEvent = async (previous: FormState, formData: FormData): Promise<FormState> => {
    const read = (name: string) => String(formData.get(name) ?? "").trim();
    const values = {
      team_id: read("team_id"),
      player_id: read("player_id"),
      event_type: read("event_type"),
      minute: read("minute"),
      notes: read("notes"),
    };
    const player = players.find(
      (candidate) => candidate.id === values.player_id && candidate.team_id === values.team_id
    );
    // Se revisa aquí porque sin señal el servidor no puede avisar a tiempo.
    if (!player) {
      return {
        values,
        fieldErrors: { player_id: "Ese jugador no está registrado en el equipo elegido." },
        formError: null,
      };
    }

    if (player.isEligible === false) {
      return {
        values,
        fieldErrors: { player_id: player.eligibilityReason ?? "Jugador no elegible para este partido." },
        formError: null,
      };
    }

    // El mismo id en el envío y en la cola: si el envío sí llegó, no se duplica.
    const eventId = crypto.randomUUID();
    formData.set("event_id", eventId);
    try {
      const result = await submitOrQueue({
        submit: () => createMatchEventAction(leagueSlug, matchId, previous, formData),
        queue: async () => {
          await queueEvent(eventId, {
            userId,
            leagueSlug,
            matchId,
            matchLabel: `${homeTeam.name} vs ${awayTeam.name}`,
            summary: `${getMatchEventTypeLabel(values.event_type as MatchEventType)}, min. ${values.minute}, ${player.full_name}`,
            values,
          });
        },
      });
      if (result) return result;
    } catch (error) {
      unstable_rethrow(error);
      return { values, fieldErrors: {}, formError: QUEUE_FAILED_MESSAGE };
    }

    setSelectedEventType("");
    setMinute("");
    return {
      values: { ...initialState.values, team_id: values.team_id },
      fieldErrors: {},
      formError: null,
      queuedMessage: QUEUED_MESSAGE,
    };
  };

  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    submitEvent,
    initialState
  );

  const homePlayers = players.filter((player) => player.team_id === homeTeam.id);
  const awayPlayers = players.filter((player) => player.team_id === awayTeam.id);
  const hasPlayers = players.length > 0;
  const canSubmit = !isPending && !isMatchCancelled && hasPlayers && selectableTeams.length > 0;

  const quickTypes: Array<{ type: MatchEventType; label: string; icon: ReactNode; style: string }> = [
    { type: "goal", label: "Gol", icon: <Volleyball className="h-5 w-5 shrink-0" aria-hidden />, style: "border-emerald-600 bg-emerald-50 text-emerald-900 active:bg-emerald-100" },
    { type: "yellow_card", label: "Amarilla", icon: <CardChip color="yellow" />, style: "border-amber-500 bg-amber-50 text-amber-900 active:bg-amber-100" },
    { type: "red_card", label: "Roja", icon: <CardChip color="red" />, style: "border-rose-600 bg-rose-50 text-rose-900 active:bg-rose-100" },
    { type: "substitution", label: "Cambio", icon: <ArrowLeftRight className="h-5 w-5 shrink-0" aria-hidden />, style: "border-blue-500 bg-blue-50 text-blue-900 active:bg-blue-100" },
  ];

  const handleQuickType = (t: string) => {
    setSelectedEventType(t);
  };

  const stepMinute = (delta: number) => {
    const current = parseInt(minute, 10) || 0;
    setMinute(String(Math.max(0, Math.min(130, current + delta))));
  };

  return (
    <form action={formAction} className="space-y-5">
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs sm:text-sm text-amber-800">
        Los eventos no actualizan automáticamente el marcador ni la tabla de posiciones en esta fase.
      </p>

      {isMatchCancelled ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs sm:text-sm text-amber-700">
          No se pueden registrar eventos en un partido cancelado.
        </p>
      ) : null}

      {!hasPlayers ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs sm:text-sm text-amber-700">
          No hay jugadores registrados activos para este partido en la temporada seleccionada.
        </p>
      ) : null}

      {/* Modo Cancha: Botones Rápidos de Evento */}
      <div>
        <p className="mb-2 text-xs font-medium text-gray-600">Acceso rápido en cancha</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {quickTypes.map((q) => {
            const isSelected = selectedEventType === q.type;
            return (
              <button
                key={q.type}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleQuickType(q.type)}
                disabled={!canSubmit}
                className={`flex min-h-12 items-center justify-center gap-2 rounded-lg border-2 p-2 text-sm font-medium transition-colors duration-150 touch-manipulation active:scale-95 ${
                  isSelected
                    ? "ring-2 ring-emerald-700 ring-offset-1 " + q.style
                    : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                }`}
              >
                {q.icon}
                <span>{q.label}</span>
                {isSelected ? <Check className="h-4 w-4 shrink-0" aria-hidden /> : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Selector de Equipo */}
        <div className="space-y-1.5">
          <label htmlFor="match-event-team-id" className="text-xs font-medium text-gray-600">
            Equipo
          </label>
          <select
            id="match-event-team-id"
            name="team_id"
            required
            disabled={!canSubmit}
            value={selectedTeamId || state.values.team_id || defaultTeamId}
            onChange={(e) => setSelectedTeamId(e.target.value)}
            className="flex h-12 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500"
          >
            {selectableTeams.length > 1 ? (
              <option value="">Selecciona un equipo</option>
            ) : null}
            {selectableTeams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
          {state.fieldErrors.team_id ? (
            <p className="text-xs text-red-600">{state.fieldErrors.team_id}</p>
          ) : null}
        </div>

        {/* Tipo de evento */}
        <div className="space-y-1.5">
          <label htmlFor="match-event-type" className="text-xs font-medium text-gray-600">
            Tipo de evento
          </label>
          <select
            id="match-event-type"
            name="event_type"
            required
            disabled={!canSubmit}
            value={selectedEventType || state.values.event_type}
            onChange={(e) => setSelectedEventType(e.target.value)}
            className="flex h-12 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500"
          >
            <option value="">Selecciona tipo</option>
            {MATCH_EVENT_TYPE_VALUES.map((eventType) => (
              <option key={eventType} value={eventType}>
                {getMatchEventTypeLabel(eventType)}
              </option>
            ))}
          </select>
          {state.fieldErrors.event_type ? (
            <p className="text-xs text-red-600">{state.fieldErrors.event_type}</p>
          ) : null}
        </div>
      </div>

      {/* Selector de Jugador */}
      <div className="space-y-1.5">
        <label htmlFor="match-event-player-id" className="text-xs font-medium text-gray-600">
          Jugador
        </label>
        <select
          id="match-event-player-id"
          name="player_id"
          required
          disabled={!canSubmit}
          defaultValue={state.values.player_id}
          className="flex h-12 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500"
        >
          <option value="">Selecciona un jugador</option>
          {selectableTeams.some((t) => t.id === homeTeam.id) && homePlayers.length > 0 ? (
            <optgroup label={homeTeam.name}>
              {homePlayers.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.isEligible === false ? "[No elegible] " : player.eligibilityWarning ? "[!] " : ""}
                  {player.full_name}
                  {player.preferred_position ? ` - ${player.preferred_position}` : ""}
                  {player.isEligible === false && player.eligibilityReason ? ` (${player.eligibilityReason})` : ""}
                </option>
              ))}
            </optgroup>
          ) : null}
          {selectableTeams.some((t) => t.id === awayTeam.id) && awayPlayers.length > 0 ? (
            <optgroup label={awayTeam.name}>
              {awayPlayers.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.isEligible === false ? "[No elegible] " : player.eligibilityWarning ? "[!] " : ""}
                  {player.full_name}
                  {player.preferred_position ? ` - ${player.preferred_position}` : ""}
                  {player.isEligible === false && player.eligibilityReason ? ` (${player.eligibilityReason})` : ""}
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
        {state.fieldErrors.player_id ? (
          <p className="text-xs text-red-600">{state.fieldErrors.player_id}</p>
        ) : null}
      </div>

      {/* Minuto con atajos */}
      <div className="space-y-1.5">
        <label htmlFor="match-event-minute" className="text-xs font-medium text-gray-600">
          Minuto de partido
        </label>
        <div className="flex items-center gap-2">
          <Input
            id="match-event-minute"
            name="minute"
            type="number"
            min={0}
            max={130}
            step={1}
            inputMode="numeric"
            required
            disabled={!canSubmit}
            value={minute}
            onChange={(e) => setMinute(e.target.value)}
            className="h-12 text-base font-medium tabular-nums"
            placeholder="Minuto (ej. 45)"
          />
          <button
            type="button"
            onClick={() => stepMinute(1)}
            disabled={!canSubmit}
            className="flex h-12 min-w-12 items-center justify-center rounded-lg border border-gray-300 bg-gray-50 text-xs font-medium tabular-nums text-gray-800 transition-colors duration-150 active:bg-gray-200 touch-manipulation"
          >
            +1&apos;
          </button>
          <button
            type="button"
            onClick={() => stepMinute(5)}
            disabled={!canSubmit}
            className="flex h-12 min-w-12 items-center justify-center rounded-lg border border-gray-300 bg-gray-50 text-xs font-medium tabular-nums text-gray-800 transition-colors duration-150 active:bg-gray-200 touch-manipulation"
          >
            +5&apos;
          </button>
        </div>
        {state.fieldErrors.minute ? (
          <p className="text-xs text-red-600">{state.fieldErrors.minute}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="match-event-notes" className="text-xs font-medium text-gray-600">
          Notas del evento (opcional)
        </label>
        <textarea
          id="match-event-notes"
          name="notes"
          rows={2}
          maxLength={280}
          disabled={!canSubmit}
          defaultValue={state.values.notes}
          className="flex w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-gray-900 placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500"
          placeholder="Comentarios adicionales del árbitro..."
        />
        {state.fieldErrors.notes ? (
          <p className="text-xs text-red-600">{state.fieldErrors.notes}</p>
        ) : null}
      </div>

      {state.formError ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs sm:text-sm text-red-700">
          {state.formError}
        </p>
      ) : null}

      {state.queuedMessage ? (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs sm:text-sm text-amber-800">
          {state.queuedMessage}
        </p>
      ) : null}

      {/* Barra de acción pegada justo encima de la navegación móvil (la nav ya cubre la safe area) */}
      <div className="sticky bottom-above-mobile-nav z-20 -mx-4 -mb-4 border-t border-gray-200 bg-white/95 p-4 backdrop-blur-md sm:static sm:mx-0 sm:mb-0 sm:border-0 sm:bg-transparent sm:p-0">
        <Button
          type="submit"
          disabled={!canSubmit}
          className="w-full sm:w-auto h-12 text-base font-medium shadow-md touch-manipulation"
        >
          {isPending ? "Registrando evento..." : "Registrar evento en cancha"}
        </Button>
      </div>
    </form>
  );
}
