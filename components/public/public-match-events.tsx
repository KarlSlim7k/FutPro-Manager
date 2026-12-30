"use client";

import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { Radio } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { EmptyState } from "@/components/ui/empty-state";
import { EventIcon } from "@/components/ui/event-icon";
import { cn } from "@/lib/utils";
import type { MatchEvent, MatchEventType, Player, Team } from "@/types/database";

type MatchEventItem = Pick<
  MatchEvent,
  "id" | "team_id" | "player_id" | "event_type" | "minute" | "notes" | "created_at"
>;
type TeamItem = Pick<Team, "id" | "name" | "slug">;
type PlayerItem = Pick<Player, "id" | "full_name">;

type EventFilter = "all" | "goals" | "cards" | "substitutions" | "penalties";

type PublicMatchEventsProps = {
  events: MatchEventItem[];
  teams: TeamItem[];
  players: PlayerItem[];
  homeTeamId?: string;
  awayTeamId?: string;
  leagueSlug: string;
  matchId?: string;
  isCompleted?: boolean;
};

type EventSummary = {
  total: number;
  goals: number;
  cards: number;
  substitutions: number;
  penalties: number;
};

const filterOptions: { key: EventFilter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "goals", label: "Goles" },
  { key: "cards", label: "Tarjetas" },
  { key: "substitutions", label: "Sustituciones" },
  { key: "penalties", label: "Penales" },
];

function formatEventType(eventType: MatchEventItem["event_type"]): string {
  const labels: Record<MatchEventItem["event_type"], string> = {
    goal: "Gol",
    own_goal: "Autogol",
    assist: "Asistencia",
    yellow_card: "Tarjeta amarilla",
    red_card: "Tarjeta roja",
    substitution: "Sustitución",
    penalty_goal: "Gol de penal",
    penalty_miss: "Penal fallado",
  };

  return labels[eventType];
}

// El color del ícono dice qué pasó; la superficie es la misma para todos.
const EVENT_TONE: Record<MatchEventType, string> = {
  goal: "text-pub-accent",
  own_goal: "text-pub-bad",
  assist: "text-pub-soft",
  yellow_card: "text-pub-warn",
  red_card: "text-pub-bad",
  substitution: "text-pub-soft",
  penalty_goal: "text-pub-accent",
  penalty_miss: "text-pub-bad",
};

function isGoalEvent(event: MatchEventItem): boolean {
  return event.event_type === "goal" || event.event_type === "own_goal";
}

function isCardEvent(event: MatchEventItem): boolean {
  return event.event_type === "yellow_card" || event.event_type === "red_card";
}

function isPenaltyEvent(event: MatchEventItem): boolean {
  return event.event_type === "penalty_goal" || event.event_type === "penalty_miss";
}

function matchesFilter(event: MatchEventItem, filter: EventFilter): boolean {
  if (filter === "all") return true;
  if (filter === "goals") return isGoalEvent(event);
  if (filter === "cards") return isCardEvent(event);
  if (filter === "substitutions") return event.event_type === "substitution";
  return isPenaltyEvent(event);
}

function resolveSideLabel(teamId: string | null, homeTeamId?: string, awayTeamId?: string): string | null {
  if (!teamId || !homeTeamId || !awayTeamId) return null;
  if (teamId === homeTeamId) return "Local";
  if (teamId === awayTeamId) return "Visitante";
  return null;
}

// Mismo orden que entrega el servidor: minuto ascendente y, a igual minuto,
// el que se registró primero.
function compareEventsLikeServer(a: MatchEventItem, b: MatchEventItem): number {
  const byMinute = (a.minute ?? 0) - (b.minute ?? 0);
  if (byMinute !== 0) return byMinute;
  return a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0;
}

function buildSummary(events: MatchEventItem[]): EventSummary {
  return {
    total: events.length,
    goals: events.filter(isGoalEvent).length,
    cards: events.filter(isCardEvent).length,
    substitutions: events.filter((event) => event.event_type === "substitution").length,
    penalties: events.filter(isPenaltyEvent).length,
  };
}

export function PublicMatchEvents({
  events,
  teams,
  players,
  homeTeamId,
  awayTeamId,
  leagueSlug,
  matchId,
  isCompleted = false,
}: PublicMatchEventsProps) {
  const [eventsList, setEventsList] = useState<MatchEventItem[]>(events);
  const [activeFilter, setActiveFilter] = useState<EventFilter>("all");
  const [liveAlert, setLiveAlert] = useState<string | null>(null);

  const [previousEvents, setPreviousEvents] = useState(events);
  if (events !== previousEvents) {
    setPreviousEvents(events);
    setEventsList(events);
  }

  useEffect(() => {
    if (!matchId) return;
    const supabase = createClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`live_events_${matchId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "match_events",
          filter: `match_id=eq.${matchId}`,
        },
        (payload: { eventType: string; new: Record<string, unknown>; old?: Record<string, unknown> }) => {
          if (payload.eventType === "INSERT") {
            const newEv = payload.new as unknown as MatchEventItem;
            setEventsList((prev) => {
              if (prev.some((e) => e.id === newEv.id)) return prev;
              return [...prev, newEv].sort(compareEventsLikeServer);
            });
            const eventTypeLabel = formatEventType(newEv.event_type);
            setLiveAlert(`Nueva incidencia: ${eventTypeLabel} (${newEv.minute}')`);
            setTimeout(() => setLiveAlert(null), 5000);
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as { id?: string } | undefined)?.id;
            if (oldId) {
              setEventsList((prev) => prev.filter((e) => e.id !== oldId));
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId]);

  const teamsMap = useMemo(() => new Map(teams.map((team) => [team.id, team])), [teams]);
  const playersMap = useMemo(() => new Map(players.map((player) => [player.id, player])), [players]);

  const summary = useMemo(() => buildSummary(eventsList), [eventsList]);

  const filteredEvents = useMemo(
    () => eventsList.filter((event) => matchesFilter(event, activeFilter)),
    [eventsList, activeFilter]
  );

  const activeFilterLabel = filterOptions.find((option) => option.key === activeFilter)?.label ?? "Todos";

  if (eventsList.length === 0) {
    return (
      <EmptyState
        tone="inverse"
        title={isCompleted ? "Eventos del partido no disponibles" : "Sin eventos registrados"}
        description={
          isCompleted
            ? "No se cuenta con el registro de goles, tarjetas ni sustituciones para este partido."
            : "Cuando se registren goles, tarjetas o sustituciones en la cédula, aparecerán aquí en vivo."
        }
      />
    );
  }

  const counts: Record<EventFilter, number> = {
    all: summary.total,
    goals: summary.goals,
    cards: summary.cards,
    substitutions: summary.substitutions,
    penalties: summary.penalties,
  };

  return (
    <section className="space-y-5" aria-label="Eventos públicos del partido">
      {liveAlert && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-pub-line bg-pub-raised px-4 py-3 text-sm font-medium text-pub-ink"
        >
          <Radio className="h-4 w-4 shrink-0 text-pub-bad" strokeWidth={1.5} aria-hidden />
          <span>{liveAlert}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtros de eventos">
        {filterOptions.map((option) => {
          const selected = activeFilter === option.key;

          return (
            <button
              key={option.key}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-label={`Filtrar por ${option.label} (${counts[option.key]})`}
              onClick={() => setActiveFilter(option.key)}
              className={cn(
                "pub-focus inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm transition-colors duration-150 sm:min-h-9",
                selected
                  ? "border-pub-accent bg-pub-raised font-medium text-pub-ink"
                  : "border-pub-line text-pub-soft hover:bg-pub-line hover:text-pub-ink"
              )}
            >
              {option.label}
              <span className="tabular-nums text-pub-muted">{counts[option.key]}</span>
            </button>
          );
        })}
      </div>

      {filteredEvents.length === 0 ? (
        <EmptyState
          tone="inverse"
          title={`Sin eventos para el filtro “${activeFilterLabel}”`}
          description="Prueba con otro filtro para ver más acciones del partido."
        />
      ) : (
        <div className="relative">
          <div className="absolute bottom-4 left-4 top-4 w-px bg-pub-line" aria-hidden />

          <ul className="space-y-4" aria-live="polite">
            {filteredEvents.map((event) => {
              const eventTypeLabel = formatEventType(event.event_type);
              const team = event.team_id ? teamsMap.get(event.team_id) : null;
              const player = event.player_id ? playersMap.get(event.player_id) : null;
              const side = resolveSideLabel(event.team_id, homeTeamId, awayTeamId);

              return (
                <li key={event.id} className="relative flex items-start gap-3">
                  <EventIcon
                    type={event.event_type}
                    className={cn("border-pub-line bg-pub-raised shadow-none", EVENT_TONE[event.event_type])}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex min-h-8 flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-display text-base font-medium tabular-nums text-pub-soft">
                        {event.minute}&apos;
                      </span>
                      <span className="text-sm font-medium text-pub-ink">{eventTypeLabel}</span>
                      {side ? <span className="text-sm text-pub-muted">{side}</span> : null}
                    </div>

                    <p className="break-words text-sm text-pub-soft">
                      <span className="text-pub-ink">{team?.name ?? "Equipo no especificado"}</span>
                      {" · "}
                      {player ? (
                        <Link
                          className="pub-focus rounded text-pub-ink underline decoration-pub-line-strong underline-offset-2 transition-colors duration-150 hover:decoration-pub-ink"
                          href={`/liga/${leagueSlug}/players/${player.id}`}
                        >
                          {player.full_name}
                        </Link>
                      ) : (
                        <span className="text-pub-muted">Jugador no especificado</span>
                      )}
                    </p>

                    {event.notes ? (
                      <p className="mt-1 break-words text-sm text-pub-muted">Notas: {event.notes}</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
