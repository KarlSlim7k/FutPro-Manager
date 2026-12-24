/**
 * Resumen de competición del inicio: estados, goles y jornadas por liga.
 */
import { isOverdue } from "@/lib/dashboard/pending-results";
import { shortRoundLabels } from "@/lib/dashboard/round-labels";

export const ROUNDS_IN_CHART = 8;

export interface CompetitionMatchRow {
  league_id: string;
  season_id: string;
  status: string;
  home_score: number | null;
  away_score: number | null;
  round_name: string | null;
  scheduled_at: string;
  leagueName: string;
  seasonName: string | null;
}

export interface RoundTrendItem {
  key: string;
  /** Nombre completo de la jornada (con temporada si el nombre se repite). */
  name: string;
  /** Etiqueta corta, única dentro de la gráfica. */
  label: string;
  matchesCount: number;
  goalsCount: number;
}

export interface LeagueTrend {
  id: string;
  name: string;
  rounds: RoundTrendItem[];
}

export interface StatusCounts {
  completed: number;
  inProgress: number;
  /** Programados que todavía no llegan a su fecha (o van dentro del margen). */
  upcoming: number;
  /** Programados cuya fecha ya pasó. */
  overdue: number;
  postponed: number;
  cancelled: number;
}

export interface CompetitionSummary {
  totalMatches: number;
  statusCounts: StatusCounts;
  totalGoals: number;
  averageGoalsPerMatch: number;
  leagues: LeagueTrend[];
  defaultLeagueId: string | null;
}

interface RoundAccumulator {
  key: string;
  roundName: string;
  seasonName: string | null;
  firstAt: number;
  matchesCount: number;
  goalsCount: number;
}

export function summarizeCompetition(rows: CompetitionMatchRow[], now: Date): CompetitionSummary {
  const statusCounts: StatusCounts = {
    completed: 0,
    inProgress: 0,
    upcoming: 0,
    overdue: 0,
    postponed: 0,
    cancelled: 0,
  };
  let totalGoals = 0;

  const leagues = new Map<string, { name: string; rounds: Map<string, RoundAccumulator> }>();
  let latestPlayed: { leagueId: string; at: number } | null = null;
  let earliestFuture: { leagueId: string; at: number } | null = null;

  for (const match of rows) {
    const at = new Date(match.scheduled_at).getTime();
    const goals =
      match.status === "completed" ? (match.home_score ?? 0) + (match.away_score ?? 0) : 0;

    if (match.status === "completed") statusCounts.completed++;
    else if (match.status === "in_progress") statusCounts.inProgress++;
    else if (match.status === "postponed") statusCounts.postponed++;
    else if (match.status === "cancelled") statusCounts.cancelled++;
    else if (match.status === "scheduled") {
      if (isOverdue(match.scheduled_at, now)) statusCounts.overdue++;
      else statusCounts.upcoming++;
    }
    totalGoals += goals;

    if (at <= now.getTime()) {
      if (!latestPlayed || at > latestPlayed.at) latestPlayed = { leagueId: match.league_id, at };
    } else if (!earliestFuture || at < earliestFuture.at) {
      earliestFuture = { leagueId: match.league_id, at };
    }

    let league = leagues.get(match.league_id);
    if (!league) {
      league = { name: match.leagueName, rounds: new Map() };
      leagues.set(match.league_id, league);
    }
    const roundName = match.round_name?.trim() || "General";
    // Dos temporadas pueden usar el mismo nombre de jornada: no se suman.
    const key = `${match.season_id}|${roundName}`;
    const round = league.rounds.get(key) ?? {
      key,
      roundName,
      seasonName: match.seasonName,
      firstAt: at,
      matchesCount: 0,
      goalsCount: 0,
    };
    round.firstAt = Math.min(round.firstAt, at);
    round.matchesCount++;
    round.goalsCount += goals;
    league.rounds.set(key, round);
  }

  const leagueTrends: LeagueTrend[] = [...leagues.entries()]
    .map(([id, league]) => {
      const ordered = [...league.rounds.values()].sort(
        (a, b) =>
          a.firstAt - b.firstAt ||
          a.roundName.localeCompare(b.roundName, "es-MX", { numeric: true })
      );
      // Un calendario generado trae jornadas futuras sin goles: se muestran las
      // últimas ya empezadas y, solo si no hay ninguna, las primeras por venir.
      const started = ordered.filter((round) => round.firstAt <= now.getTime());
      const shown = started.length
        ? started.slice(-ROUNDS_IN_CHART)
        : ordered.slice(0, ROUNDS_IN_CHART);
      const names = shown.map((round) => {
        const repeated = shown.filter((other) => other.roundName === round.roundName).length > 1;
        return repeated && round.seasonName
          ? `${round.roundName} · ${round.seasonName}`
          : round.roundName;
      });
      const labels = shortRoundLabels(shown.map((round) => round.roundName));
      return {
        id,
        name: league.name,
        rounds: shown.map((round, index) => ({
          key: round.key,
          name: names[index],
          label: labels[index],
          matchesCount: round.matchesCount,
          goalsCount: round.goalsCount,
        })),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "es-MX"));

  return {
    totalMatches: rows.length,
    statusCounts,
    totalGoals,
    averageGoalsPerMatch: statusCounts.completed > 0 ? totalGoals / statusCounts.completed : 0,
    leagues: leagueTrends,
    defaultLeagueId: latestPlayed?.leagueId ?? earliestFuture?.leagueId ?? null,
  };
}
