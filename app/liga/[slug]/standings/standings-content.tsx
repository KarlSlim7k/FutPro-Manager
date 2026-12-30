import { EmptyState } from "@/components/ui/empty-state";
import { StandingsTableView } from "@/components/standings/standings-table-view";
import type { StandingRowViewModel, StandingTeamSummary } from "@/components/standings/types";
import { TopScorersTable } from "@/components/stats/top-scorers-table";
import { FairPlayTable } from "@/components/stats/fair-play-table";
import { StatsPanel } from "@/components/stats/stats-panel";
import { PlayoffBracket } from "@/components/playoffs/playoff-bracket";
import type { StatsTabType } from "@/components/stats/season-stats-tabs";
import { createPublicClient } from "@/lib/supabase/public";
import { getSeasonStats } from "@/lib/stats/get-season-stats";
import { getSeasonPlayoffs } from "@/lib/playoffs/get-season-playoffs";
import { SEASON_STATUS_LABELS } from "@/lib/labels/status-labels";
import { formatCalendarDate } from "@/lib/dates/format-match-date";
import type { SeasonStatus, Standing } from "@/types/database";

type StandingItem = Pick<
  Standing,
  | "id"
  | "team_id"
  | "played"
  | "won"
  | "drawn"
  | "lost"
  | "goals_for"
  | "goals_against"
  | "goal_difference"
  | "points"
  | "updated_at"
>;

interface StandingsContentProps {
  leagueId: string;
  leagueSlug: string;
  seasonId: string;
  seasonName: string;
  seasonStatus: SeasonStatus;
  seasonStart: string;
  seasonEnd: string;
  currentTab: StatsTabType;
}

/**
 * Contenido pesado de standings: se renderiza dentro de <Suspense>
 * para que el shell (header/nav/selector/tabs) llegue al instante
 * mientras la tabla, rachas y stats se transmiten por streaming.
 */
export async function StandingsContent({
  leagueId,
  leagueSlug,
  seasonId,
  seasonName,
  seasonStatus,
  seasonStart,
  seasonEnd,
  currentTab,
}: StandingsContentProps) {
  const supabase = createPublicClient();

  const { data: standingsData, error: standingsError } = await supabase
    .from("standings")
    .select("id, team_id, played, won, drawn, lost, goals_for, goals_against, goal_difference, points, updated_at")
    .eq("league_id", leagueId)
    .eq("season_id", seasonId)
    .order("points", { ascending: false })
    .order("goal_difference", { ascending: false })
    .order("goals_for", { ascending: false, nullsFirst: false });

  if (standingsError) {
    throw standingsError;
  }

  const standings = (standingsData ?? []) as StandingItem[];
  const teamIds = [...new Set(standings.map((standing) => standing.team_id))];

  let teams: StandingTeamSummary[] = [];
  const formMap = new Map<string, ("W" | "D" | "L")[]>();

  if (teamIds.length > 0) {
    const [
      { data: teamsData, error: teamsError },
      { data: completedMatchesData },
    ] = await Promise.all([
      supabase
        .from("teams")
        .select("id, name, slug, logo_url")
        .eq("league_id", leagueId)
        .in("id", teamIds),
      supabase
        .from("matches")
        .select("home_team_id, away_team_id, home_score, away_score, scheduled_at")
        .eq("league_id", leagueId)
        .eq("season_id", seasonId)
        .eq("status", "completed")
        .not("home_score", "is", null)
        .not("away_score", "is", null)
        .order("scheduled_at", { ascending: false, nullsFirst: false })
        .limit(teamIds.length * 5),
    ]);

    if (teamsError) {
      throw teamsError;
    }

    teams = (teamsData ?? []) as StandingTeamSummary[];

    for (const match of completedMatchesData ?? []) {
      if (match.home_score === null || match.away_score === null) continue;
      const hScore = match.home_score;
      const aScore = match.away_score;
      let hResult: "W" | "D" | "L" = "D";
      let aResult: "W" | "D" | "L" = "D";
      if (hScore > aScore) {
        hResult = "W";
        aResult = "L";
      } else if (hScore < aScore) {
        hResult = "L";
        aResult = "W";
      }

      const hList = formMap.get(match.home_team_id) || [];
      if (hList.length < 5) {
        hList.push(hResult);
        formMap.set(match.home_team_id, hList);
      }

      const aList = formMap.get(match.away_team_id) || [];
      if (aList.length < 5) {
        aList.push(aResult);
        formMap.set(match.away_team_id, aList);
      }
    }

    for (const [tId, results] of formMap.entries()) {
      formMap.set(tId, [...results].reverse());
    }
  }

  const teamMap = new Map(teams.map((team) => [team.id, team]));

  const sortedStandings: StandingRowViewModel[] = standings
    .map((standing) => ({
      ...standing,
      team: teamMap.get(standing.team_id) ?? null,
      form: formMap.get(standing.team_id) || [],
    }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.goal_difference !== a.goal_difference) return b.goal_difference - a.goal_difference;
      const aGf = a.goals_for ?? -1;
      const bGf = b.goals_for ?? -1;
      if (bGf !== aGf) return bGf - aGf;
      const aName = a.team?.name ?? "";
      const bName = b.team?.name ?? "";
      return aName.localeCompare(bName, "es", { sensitivity: "base" });
    });

  const needsStats = currentTab === "scorers" || currentTab === "fair-play";
  const needsPlayoffs = currentTab === "playoffs";

  const [seasonStats, playoffsData] = await Promise.all([
    needsStats
      ? getSeasonStats({ supabase, leagueId, seasonId })
      : Promise.resolve({ topScorers: [], fairPlayTeams: [], fairPlayPlayers: [] }),
    needsPlayoffs
      ? getSeasonPlayoffs({ supabase, leagueId, seasonId })
      : Promise.resolve({
          roundOf16: [],
          quarterFinals: [],
          semiFinals: [],
          thirdPlace: null,
          final: null,
          hasPlayoffs: false,
        }),
  ]);

  const seasonMeta = `${seasonName} · ${SEASON_STATUS_LABELS[seasonStatus]} · ${formatCalendarDate(seasonStart)} – ${formatCalendarDate(seasonEnd)} · ${sortedStandings.length} equipos`;

  return (
    <>
      {currentTab === "standings" && (
        sortedStandings.length === 0 ? (
          <EmptyState
            tone="inverse"
            title="Sin tabla para la temporada seleccionada"
            description="Aún no hay tabla de posiciones generada para esta temporada. La tabla se actualiza automáticamente cuando se guardan resultados de partidos finalizados."
          />
        ) : (
          <StatsPanel id="standings-heading" title="Clasificación general" aside={seasonMeta}>
            <StandingsTableView rows={sortedStandings} leagueSlug={leagueSlug} basePath="/liga" theme="dark" />
          </StatsPanel>
        )
      )}

      {currentTab === "playoffs" && (
        <StatsPanel id="playoffs-heading" title="Liguilla y fases finales" aside={seasonMeta}>
          <PlayoffBracket
            bracket={playoffsData}
            leagueSlug={leagueSlug}
            basePath="/liga"
            theme="dark"
          />
        </StatsPanel>
      )}

      {currentTab === "scorers" && (
        <StatsPanel id="scorers-heading" title="Tabla de goleo individual" aside={seasonMeta}>
          <TopScorersTable
            scorers={seasonStats.topScorers}
            leagueSlug={leagueSlug}
            basePath="/liga"
            theme="dark"
          />
        </StatsPanel>
      )}

      {currentTab === "fair-play" && (
        <StatsPanel id="fair-play-heading" title="Fair play y amonestaciones" aside={seasonMeta}>
          <FairPlayTable
            teams={seasonStats.fairPlayTeams}
            players={seasonStats.fairPlayPlayers}
            leagueSlug={leagueSlug}
            basePath="/liga"
            theme="dark"
          />
        </StatsPanel>
      )}
    </>
  );
}
