/** Reglas puras de las tarjetas sociales de liga (sin consultas ni JSX). */
import { isMatchScoreVisible } from "@/lib/labels/status-labels";
import type { MatchStatus, SeasonStatus } from "@/types/database";

/** Mismo margen que la portada de liga: un "programado" vencido no es próximo. */
const UPCOMING_GRACE_MS = 12 * 60 * 60 * 1000;

export interface OgMatch {
  id: string;
  status: MatchStatus;
  scheduled_at: string | null;
  round_name: string | null;
  home_team_id: string;
  away_team_id: string;
  home_score: number | null;
  away_score: number | null;
}

/**
 * Temporada que representa a la liga. `seasons` llega de la más reciente a la
 * más antigua: la activa; si no hay, la más reciente que no sea borrador.
 */
export function pickSeason<T extends { status: SeasonStatus }>(
  seasons: T[]
): T | null {
  return (
    seasons.find((season) => season.status === "active") ??
    seasons.find((season) => season.status !== "draft") ??
    seasons[0] ??
    null
  );
}

/** Marcador real, o `null` si el estado no lo muestra o falta el dato. */
export function visibleScore(
  match: Pick<OgMatch, "status" | "home_score" | "away_score">
): { home: number; away: number } | null {
  const { status, home_score: home, away_score: away } = match;
  if (!isMatchScoreVisible(status) || home === null || away === null) {
    return null;
  }
  return { home, away };
}

export function formatGoalDifference(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

export function countLabel(
  count: number,
  singular: string,
  plural: string
): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Mismo orden que la página de tabla de posiciones. */
export function sortStandings<
  T extends {
    points: number;
    goal_difference: number;
    goals_for: number | null;
    teamName: string;
  },
>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) =>
      b.points - a.points ||
      b.goal_difference - a.goal_difference ||
      (b.goals_for ?? -1) - (a.goals_for ?? -1) ||
      a.teamName.localeCompare(b.teamName, "es", { sensitivity: "base" })
  );
}

/** "Jornada 2" antes que "Jornada 10"; sin jornada al final. */
function compareRounds(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.localeCompare(b, "es", { numeric: true, sensitivity: "base" });
}

function time(match: OgMatch): number | null {
  const value = match.scheduled_at ? Date.parse(match.scheduled_at) : NaN;
  return Number.isNaN(value) ? null : value;
}

/** Fecha ascendente con los partidos sin fecha al final. */
function byDate(a: OgMatch, b: OgMatch): number {
  const ta = time(a) ?? Number.MAX_SAFE_INTEGER;
  const tb = time(b) ?? Number.MAX_SAFE_INTEGER;
  return ta - tb || compareRounds(a.round_name, b.round_name);
}

/** En juego, próximos con fecha, finalizados, pendientes sin fecha y el resto. */
function highlightTier(match: OgMatch, cutoff: number): number {
  if (match.status === "in_progress") return 0;
  if (match.status === "completed") return 2;
  if (match.status !== "scheduled") return 4;
  const at = time(match);
  if (at === null) return 3;
  return at >= cutoff ? 1 : 4;
}

/** Jornada destacada del calendario y hasta `limit` de sus partidos. */
export function selectHighlightMatches<T extends OgMatch>(
  matches: T[],
  limit = 4,
  now = Date.now()
): { roundName: string | null; matches: T[] } {
  const cutoff = now - UPCOMING_GRACE_MS;
  const sorted = [...matches].sort((a, b) => {
    const tier = highlightTier(a, cutoff);
    const diff = tier - highlightTier(b, cutoff);
    if (diff !== 0) return diff;
    // Entre finalizados gana el más reciente (o la jornada más alta).
    if (tier === 2) {
      return (
        (time(b) ?? 0) - (time(a) ?? 0) ||
        compareRounds(b.round_name, a.round_name)
      );
    }
    return byDate(a, b);
  });

  const roundName = sorted[0]?.round_name ?? null;
  const inRound = roundName
    ? sorted.filter((match) => match.round_name === roundName)
    : sorted;
  return { roundName, matches: inRound.slice(0, limit) };
}

/** Próxima jornada que se puede pronosticar y hasta `limit` de sus partidos. */
export function selectQuinielaMatches<T extends OgMatch>(
  matches: T[],
  limit = 3,
  now = Date.now()
): { roundName: string | null; matches: T[] } {
  const cutoff = now - UPCOMING_GRACE_MS;
  const open = matches
    .filter((match) => {
      if (match.status !== "scheduled") return false;
      const at = time(match);
      return at === null || at >= cutoff;
    })
    .sort(byDate);

  const roundName = open[0]?.round_name ?? null;
  const inRound = roundName
    ? open.filter((match) => match.round_name === roundName)
    : open;
  return { roundName, matches: inRound.slice(0, limit) };
}

/**
 * "Pérez 12', 45' (P) · López 80'": un nombre por jugador. El minuto 0 se toma
 * como no registrado.
 */
export function formatScorers(
  goals: {
    playerId: string;
    name: string;
    minute: number | null;
    penalty: boolean;
  }[]
): string {
  const byPlayer = new Map<string, { name: string; marks: string[] }>();
  for (const goal of goals) {
    const entry = byPlayer.get(goal.playerId) ?? { name: goal.name, marks: [] };
    const mark = [
      goal.minute ? `${goal.minute}'` : null,
      goal.penalty ? "(P)" : null,
    ]
      .filter(Boolean)
      .join(" ");
    if (mark) entry.marks.push(mark);
    byPlayer.set(goal.playerId, entry);
  }
  return Array.from(byPlayer.values(), ({ name, marks }) =>
    marks.length ? `${name} ${marks.join(", ")}` : name
  ).join(" · ");
}

/** Inscripción vigente: activa en `seasonId`, activa o, si no, la más nueva. */
export function pickRegistration<
  T extends { status: string; season_id: string },
>(registrations: T[], seasonId: string | null): T | null {
  const active = registrations.filter((item) => item.status === "active");
  return (
    active.find((item) => item.season_id === seasonId) ??
    active[0] ??
    registrations[0] ??
    null
  );
}
