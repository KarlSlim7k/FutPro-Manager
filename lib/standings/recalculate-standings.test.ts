import { describe, it, expect, vi } from "vitest";
import { recalculateStandingsForSeason } from "./recalculate-standings";
import type { SupabaseClient } from "@supabase/supabase-js";

type Row = Record<string, unknown>;

/** Aplica de verdad los filtros .eq() que pide el código, salvo liga y temporada. */
function createMockSupabaseStandings({
  teams = [] as Row[],
  matches = [] as Row[],
  baselines = [] as Row[],
  failing = null as string | null,
} = {}) {
  const upsertSpy = vi.fn().mockResolvedValue({ error: null });
  const tables: Record<string, Row[]> = {
    teams: teams.map((t) => ({ status: "active", ...t })),
    matches: matches.map((m) => ({ status: "completed", stage: "regular_season", ...m })),
    standings_baselines: baselines,
  };

  return {
    from: vi.fn((table: string) => {
      let rows = tables[table] ?? [];
      const result = () =>
        table === failing ? { data: null, error: { message: "sin acceso" } } : { data: rows, error: null };
      const query = {
        select: () => query,
        order: () => query,
        eq: (key: string, value: unknown) => {
          if (key !== "league_id" && key !== "season_id") rows = rows.filter((r) => r[key] === value);
          return query;
        },
        upsert: upsertSpy,
        then: (resolve: (value: ReturnType<typeof result>) => unknown) => resolve(result()),
      };
      return query;
    }),
    _upsertSpy: upsertSpy,
  } as unknown as SupabaseClient & { _upsertSpy: ReturnType<typeof vi.fn> };
}

const run = (supabase: SupabaseClient) =>
  recalculateStandingsForSeason({ supabase, leagueId: "l1", seasonId: "s1" });

describe("recalculateStandingsForSeason", () => {
  it("returns an error if no teams are found", async () => {
    const supabase = createMockSupabaseStandings({ teams: [] });
    const result = await recalculateStandingsForSeason({
      supabase,
      leagueId: "l1",
      seasonId: "s1",
    });

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe("NO_TEAMS");
  });

  it("calculates standings accurately for wins, draws, losses and goal differences", async () => {
    const teams = [{ id: "team-a" }, { id: "team-b" }, { id: "team-c" }];
    const matches = [
      // team-a wins against team-b (3 - 1)
      { home_team_id: "team-a", away_team_id: "team-b", home_score: 3, away_score: 1 },
      // team-b draws with team-c (2 - 2)
      { home_team_id: "team-b", away_team_id: "team-c", home_score: 2, away_score: 2 },
    ];

    const supabase = createMockSupabaseStandings({ teams, matches });
    const result = await recalculateStandingsForSeason({
      supabase,
      leagueId: "l1",
      seasonId: "s1",
    });

    expect(result.success).toBe(true);
    expect(result.teamsCount).toBe(3);
    expect(result.matchesCount).toBe(2);
    expect(result.skippedMatchesCount).toBe(0);

    const teamARow = result.standingsRows.find((r) => r.teamId === "team-a");
    const teamBRow = result.standingsRows.find((r) => r.teamId === "team-b");
    const teamCRow = result.standingsRows.find((r) => r.teamId === "team-c");

    // Team A: 1 played, 1 won, 0 drawn, 0 lost, GF: 3, GA: 1, GD: +2, PTS: 3
    expect(teamARow).toEqual({
      teamId: "team-a",
      played: 1,
      won: 1,
      drawn: 0,
      lost: 0,
      goalsFor: 3,
      goalsAgainst: 1,
      goalDifference: 2,
      points: 3,
    });

    // Team B: 2 played, 0 won, 1 drawn, 1 lost, GF: 3, GA: 5, GD: -2, PTS: 1
    expect(teamBRow).toEqual({
      teamId: "team-b",
      played: 2,
      won: 0,
      drawn: 1,
      lost: 1,
      goalsFor: 3,
      goalsAgainst: 5,
      goalDifference: -2,
      points: 1,
    });

    // Team C: 1 played, 0 won, 1 drawn, 0 lost, GF: 2, GA: 2, GD: 0, PTS: 1
    expect(teamCRow).toEqual({
      teamId: "team-c",
      played: 1,
      won: 0,
      drawn: 1,
      lost: 0,
      goalsFor: 2,
      goalsAgainst: 2,
      goalDifference: 0,
      points: 1,
    });

    expect(supabase._upsertSpy).toHaveBeenCalledTimes(1);
  });

  it("skips matches that involve unknown teams and counts them in skippedMatchesCount", async () => {
    const teams = [{ id: "team-a" }, { id: "team-b" }];
    const matches = [
      { home_team_id: "team-a", away_team_id: "unknown-team", home_score: 2, away_score: 0 },
    ];

    const supabase = createMockSupabaseStandings({ teams, matches });
    const result = await recalculateStandingsForSeason({
      supabase,
      leagueId: "l1",
      seasonId: "s1",
    });

    expect(result.success).toBe(true);
    expect(result.skippedMatchesCount).toBe(1);

    const teamARow = result.standingsRows.find((r) => r.teamId === "team-a");
    expect(teamARow?.played).toBe(0);
  });

  describe("seasons imported with accumulated totals", () => {
    const baselines = [
      { team_id: "team-a", played: 36, won: 25, drawn: 1, lost: 10, goals_for: 63, goals_against: 12, points: 76 },
    ];
    const teams = [{ id: "team-a" }, { id: "team-b" }];
    const win = { home_team_id: "team-a", away_team_id: "team-b", home_score: 2, away_score: 0 };

    it("adds the loaded matches to the accumulated totals", async () => {
      const result = await run(createMockSupabaseStandings({ teams, baselines, matches: [win, win] }));
      expect(result.standingsRows.find((r) => r.teamId === "team-a")).toMatchObject({
        played: 38, won: 27, drawn: 1, lost: 10, goalsFor: 67, goalsAgainst: 12, goalDifference: 55, points: 82,
      });
    });

    it("does not count playoff matches", async () => {
      const matches = [{ ...win, stage: "quarter_finals" }];
      const result = await run(createMockSupabaseStandings({ teams, baselines, matches }));
      expect(result.standingsRows.find((r) => r.teamId === "team-a")).toMatchObject({ played: 36, points: 76 });
    });

    it("leaves the table alone when the totals cannot be read", async () => {
      const supabase = createMockSupabaseStandings({ teams, matches: [win], failing: "standings_baselines" });
      expect((await run(supabase)).success).toBe(false);
      expect(supabase._upsertSpy).not.toHaveBeenCalled();
    });

    it("preserves null breakdown columns for summary-only official baselines and skips unscored matches", async () => {
      const summaryBaselines = [
        {
          team_id: "team-a",
          played: 1,
          won: null,
          drawn: null,
          lost: null,
          goals_for: null,
          goals_against: null,
          goal_difference: 2,
          points: 3,
        },
        {
          team_id: "team-b",
          played: 1,
          won: null,
          drawn: null,
          lost: null,
          goals_for: null,
          goals_against: null,
          goal_difference: -2,
          points: 0,
        },
      ];
      const matches = [
        win,
        { home_team_id: "team-a", away_team_id: "team-b", home_score: null, away_score: null },
      ];
      const result = await run(createMockSupabaseStandings({ teams, baselines: summaryBaselines, matches }));
      expect(result.success).toBe(true);
      expect(result.standingsRows.find((r) => r.teamId === "team-a")).toEqual({
        teamId: "team-a",
        played: 2,
        won: null,
        drawn: null,
        lost: null,
        goalsFor: null,
        goalsAgainst: null,
        goalDifference: 4,
        points: 6,
      });
    });
  });

  it("hides archived teams but keeps the points their rivals won", async () => {
    const result = await run(
      createMockSupabaseStandings({
        teams: [{ id: "team-a" }, { id: "team-b", status: "archived" }],
        matches: [{ home_team_id: "team-a", away_team_id: "team-b", home_score: 2, away_score: 0 }],
      })
    );
    expect(result.standingsRows).toHaveLength(1);
    expect(result.standingsRows[0]).toMatchObject({ teamId: "team-a", won: 1, points: 3 });
    expect(result.skippedMatchesCount).toBe(0);
  });
});
