import { describe, expect, it } from "vitest";
import { summarizeCompetition, type CompetitionMatchRow } from "./competition";

const now = new Date("2026-12-23T18:00:00Z");

function match(overrides: Partial<CompetitionMatchRow>): CompetitionMatchRow {
  return {
    league_id: "a",
    season_id: "s1",
    status: "completed",
    home_score: 1,
    away_score: 0,
    round_name: "Jornada 1",
    scheduled_at: "2026-09-01T12:00:00Z",
    leagueName: "Liga A",
    seasonName: "Temporada 2026",
    ...overrides,
  };
}

describe("summarizeCompetition", () => {
  it("separa las jornadas homónimas de ligas distintas", () => {
    const summary = summarizeCompetition(
      [
        match({ home_score: 2, away_score: 1 }),
        match({
          league_id: "b",
          leagueName: "Liga B",
          home_score: 4,
          scheduled_at: "2026-09-08T12:00:00Z",
        }),
      ],
      now
    );
    expect(summary.leagues.map((league) => [league.name, league.rounds[0].goalsCount])).toEqual([
      ["Liga A", 3],
      ["Liga B", 4],
    ]);
    expect(summary.defaultLeagueId).toBe("b");
    expect(summary.totalGoals).toBe(7);
  });

  it("elige por defecto la liga del último partido jugado, no la de un calendario futuro", () => {
    const summary = summarizeCompetition(
      [
        match({ league_id: "futura", status: "scheduled", scheduled_at: "2027-03-01T12:00:00Z" }),
        match({ league_id: "jugada" }),
      ],
      now
    );
    expect(summary.defaultLeagueId).toBe("jugada");
  });

  it("ordena por la fecha más antigua de cada jornada y deja las últimas 8", () => {
    const rows = Array.from({ length: 10 }, (_, index) =>
      match({
        round_name: `Jornada ${index + 1}`,
        scheduled_at: `2026-09-${String(index + 1).padStart(2, "0")}T12:00:00Z`,
      })
    );
    // Un partido reprogramado no mueve la jornada de lugar.
    rows.push(match({ round_name: "Jornada 3", scheduled_at: "2026-11-30T12:00:00Z" }));
    const [league] = summarizeCompetition([...rows].reverse(), now).leagues;
    expect(league.rounds.map((round) => round.label)).toEqual([
      "J3",
      "J4",
      "J5",
      "J6",
      "J7",
      "J8",
      "J9",
      "J10",
    ]);
    expect(league.rounds[0].matchesCount).toBe(2);
  });

  const calendar = (months: string, count: number, first: number) =>
    Array.from({ length: count }, (_, index) =>
      match({
        round_name: `Jornada ${first + index}`,
        status: months === "2027-02" ? "scheduled" : "completed",
        scheduled_at: `${months}-${String(index + 1).padStart(2, "0")}T12:00:00Z`,
      })
    );
  const labels = (rows: CompetitionMatchRow[]) =>
    summarizeCompetition(rows, now).leagues[0].rounds.map((round) => round.label);

  it("un calendario recién generado no desplaza a las jornadas ya empezadas", () => {
    const rows = [...calendar("2026-09", 3, 1), ...calendar("2027-02", 12, 4)];
    expect(labels(rows)).toEqual(["J1", "J2", "J3"]);
  });

  it("sin jornadas empezadas muestra las 8 primeras futuras", () => {
    expect(labels(calendar("2027-02", 12, 1))).toEqual(
      ["J1", "J2", "J3", "J4", "J5", "J6", "J7", "J8"]
    );
  });

  it("no suma la misma jornada de dos temporadas", () => {
    const [league] = summarizeCompetition(
      [
        match({}),
        match({
          season_id: "s2",
          seasonName: "Temporada 2027",
          scheduled_at: "2026-10-01T12:00:00Z",
        }),
      ],
      now
    ).leagues;
    expect(league.rounds.map((round) => [round.label, round.name])).toEqual([
      ["J1", "Jornada 1 · Temporada 2026"],
      ["J1 2", "Jornada 1 · Temporada 2027"],
    ]);
  });

  it("distingue los programados por jugar de los vencidos y solo suma goles finalizados", () => {
    const summary = summarizeCompetition(
      [
        match({ status: "scheduled", scheduled_at: "2026-09-13T12:00:00Z" }),
        match({ status: "scheduled", scheduled_at: "2027-01-13T12:00:00Z" }),
        match({ status: "in_progress", home_score: 5 }),
        match({ status: "postponed" }),
        match({ status: "cancelled" }),
        match({ home_score: 2, away_score: 2, round_name: null }),
      ],
      now
    );
    expect(summary.statusCounts).toEqual({
      completed: 1,
      inProgress: 1,
      upcoming: 1,
      overdue: 1,
      postponed: 1,
      cancelled: 1,
    });
    expect(summary.totalGoals).toBe(4);
    expect(summary.averageGoalsPerMatch).toBe(4);
    expect(summary.leagues[0].rounds.map((round) => round.name)).toContain("General");
  });

  it("sin partidos no inventa ligas", () => {
    const summary = summarizeCompetition([], now);
    expect(summary).toMatchObject({ totalMatches: 0, leagues: [], defaultLeagueId: null });
  });
});
