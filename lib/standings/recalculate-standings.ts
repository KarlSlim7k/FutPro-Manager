import type { SupabaseClient } from "@supabase/supabase-js";

type RecalculateStats = {
  played: number;
  won: number | null;
  drawn: number | null;
  lost: number | null;
  goals_for: number | null;
  goals_against: number | null;
  goal_difference: number;
  points: number;
};

type BaselineRow = {
  team_id: string;
  played: number;
  won: number | null;
  drawn: number | null;
  lost: number | null;
  goals_for: number | null;
  goals_against: number | null;
  goal_difference?: number | null;
  points: number;
};

export type RecalculateStandingsError = {
  code?: string;
  message: string;
  details?: string;
};

export type RecalculateStandingsRowSummary = {
  teamId: string;
  played: number;
  won: number | null;
  drawn: number | null;
  lost: number | null;
  goalsFor: number | null;
  goalsAgainst: number | null;
  goalDifference: number;
  points: number;
};

export type RecalculateStandingsForSeasonResult = {
  success: boolean;
  teamsCount: number;
  matchesCount: number;
  rowsCount: number;
  skippedMatchesCount: number;
  standingsRows: RecalculateStandingsRowSummary[];
  error?: RecalculateStandingsError;
};

interface RecalculateStandingsForSeasonParams {
  supabase: SupabaseClient;
  leagueId: string;
  seasonId: string;
}

function toControlledError(error: {
  code?: string;
  message?: string;
  details?: string;
}): RecalculateStandingsError {
  return {
    code: error.code,
    message: error.message ?? "Unknown error",
    details: error.details,
  };
}

export async function recalculateStandingsForSeason({
  supabase,
  leagueId,
  seasonId,
}: RecalculateStandingsForSeasonParams): Promise<RecalculateStandingsForSeasonResult> {
  const { data: teamsData, error: teamsError } = await supabase
    .from("teams")
    .select("id, status")
    .eq("league_id", leagueId)
    .order("id", { ascending: true });

  if (teamsError) {
    return {
      success: false,
      teamsCount: 0,
      matchesCount: 0,
      rowsCount: 0,
      skippedMatchesCount: 0,
      standingsRows: [],
      error: toControlledError(teamsError),
    };
  }

  // Los archivados no salen en la tabla, pero sus partidos sí cuentan para el rival.
  const allTeams = teamsData ?? [];
  const teams = allTeams.filter((team) => team.status !== "archived");

  if (teams.length === 0) {
    return {
      success: false,
      teamsCount: 0,
      matchesCount: 0,
      rowsCount: 0,
      skippedMatchesCount: 0,
      standingsRows: [],
      error: {
        code: "NO_TEAMS",
        message: "No teams available for standings recalculation.",
      },
    };
  }

  const { data: matchesData, error: matchesError } = await supabase
    .from("matches")
    .select("home_team_id, away_team_id, home_score, away_score")
    .eq("league_id", leagueId)
    .eq("season_id", seasonId)
    .eq("status", "completed")
    .eq("stage", "regular_season");

  if (matchesError) {
    return {
      success: false,
      teamsCount: teams.length,
      matchesCount: 0,
      rowsCount: 0,
      skippedMatchesCount: 0,
      standingsRows: [],
      error: toControlledError(matchesError),
    };
  }

  // Lo acumulado en jornadas que se importaron ya sumadas, sin sus partidos.
  const { data: baselinesData, error: baselinesError } = await supabase
    .from("standings_baselines")
    .select("team_id, played, won, drawn, lost, goals_for, goals_against, goal_difference, points")
    .eq("season_id", seasonId);

  // Sin el saldo se sobrescribiría la tabla con datos incompletos: mejor no tocarla.
  if (baselinesError) {
    return {
      success: false,
      teamsCount: teams.length,
      matchesCount: 0,
      rowsCount: 0,
      skippedMatchesCount: 0,
      standingsRows: [],
      error: toControlledError(baselinesError),
    };
  }

  const matches = matchesData ?? [];
  const stats = new Map<string, RecalculateStats>();

  for (const team of allTeams) {
    stats.set(team.id, {
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goals_for: 0,
      goals_against: 0,
      goal_difference: 0,
      points: 0,
    });
  }

  for (const baseline of (baselinesData ?? []) as BaselineRow[]) {
    if (!stats.has(baseline.team_id)) continue;
    const isSummaryOnly = baseline.won === null;
    stats.set(baseline.team_id, {
      played: baseline.played,
      won: isSummaryOnly ? null : baseline.won,
      drawn: isSummaryOnly ? null : baseline.drawn,
      lost: isSummaryOnly ? null : baseline.lost,
      goals_for: isSummaryOnly ? null : baseline.goals_for,
      goals_against: isSummaryOnly ? null : baseline.goals_against,
      goal_difference: isSummaryOnly
        ? (baseline.goal_difference ?? 0)
        : (baseline.goals_for ?? 0) - (baseline.goals_against ?? 0),
      points: baseline.points,
    });
  }

  let skippedMatchesCount = 0;

  for (const match of matches) {
    if (match.home_score === null || match.away_score === null) {
      continue;
    }

    const homeStats = stats.get(match.home_team_id);
    const awayStats = stats.get(match.away_team_id);

    if (!homeStats || !awayStats) {
      skippedMatchesCount += 1;
      continue;
    }

    homeStats.played += 1;
    awayStats.played += 1;

    homeStats.goal_difference += match.home_score - match.away_score;
    awayStats.goal_difference += match.away_score - match.home_score;

    if (homeStats.goals_for !== null && homeStats.goals_against !== null) {
      homeStats.goals_for += match.home_score;
      homeStats.goals_against += match.away_score;
    }
    if (awayStats.goals_for !== null && awayStats.goals_against !== null) {
      awayStats.goals_for += match.away_score;
      awayStats.goals_against += match.home_score;
    }

    if (match.home_score > match.away_score) {
      if (homeStats.won !== null) homeStats.won += 1;
      homeStats.points += 3;
      if (awayStats.lost !== null) awayStats.lost += 1;
    } else if (match.home_score < match.away_score) {
      if (awayStats.won !== null) awayStats.won += 1;
      awayStats.points += 3;
      if (homeStats.lost !== null) homeStats.lost += 1;
    } else {
      if (homeStats.drawn !== null) homeStats.drawn += 1;
      if (awayStats.drawn !== null) awayStats.drawn += 1;
      homeStats.points += 1;
      awayStats.points += 1;
    }
  }

  const rows = teams.map((team) => {
    const teamStats = stats.get(team.id)!;

    return {
      league_id: leagueId,
      season_id: seasonId,
      team_id: team.id,
      played: Math.max(0, teamStats.played),
      won: teamStats.won,
      drawn: teamStats.drawn,
      lost: teamStats.lost,
      goals_for: teamStats.goals_for,
      goals_against: teamStats.goals_against,
      goal_difference: teamStats.goal_difference,
      points: Math.max(0, teamStats.points),
    };
  });

  const standingsRows = rows.map((row) => ({
    teamId: row.team_id,
    played: row.played,
    won: row.won,
    drawn: row.drawn,
    lost: row.lost,
    goalsFor: row.goals_for,
    goalsAgainst: row.goals_against,
    goalDifference: row.goal_difference,
    points: row.points,
  }));

  const { error: upsertError } = await supabase
    .from("standings")
    .upsert(rows, { onConflict: "season_id,team_id" });

  if (upsertError) {
    return {
      success: false,
      teamsCount: teams.length,
      matchesCount: matches.length,
      rowsCount: rows.length,
      skippedMatchesCount,
      standingsRows,
      error: toControlledError(upsertError),
    };
  }

  return {
    success: true,
    teamsCount: teams.length,
    matchesCount: matches.length,
    rowsCount: rows.length,
    skippedMatchesCount,
    standingsRows,
  };
}
