import { describe, expect, it } from "vitest";
import {
  countLabel,
  formatGoalDifference,
  formatScorers,
  pickRegistration,
  pickSeason,
  selectHighlightMatches,
  selectQuinielaMatches,
  sortStandings,
  visibleScore,
  type OgMatch,
} from "./liga-format";

const NOW = Date.parse("2026-12-29T18:00:00Z");

function match(id: string, overrides: Partial<OgMatch>): OgMatch {
  return {
    id,
    status: "scheduled",
    scheduled_at: "2027-01-03T18:00:00Z",
    round_name: "Jornada 1",
    home_team_id: "a",
    away_team_id: "b",
    home_score: null,
    away_score: null,
    ...overrides,
  };
}

describe("visibleScore", () => {
  it("no inventa un 0 - 0 con marcador nulo o partido sin jugar", () => {
    const score = { home_score: 0, away_score: 0 };
    expect(visibleScore({ ...score, status: "scheduled" })).toBeNull();
    expect(visibleScore({ ...score, status: "postponed" })).toBeNull();
    expect(
      visibleScore({ status: "completed", home_score: null, away_score: null })
    ).toBeNull();
    expect(visibleScore({ ...score, status: "completed" })).toEqual({
      home: 0,
      away: 0,
    });
  });
});

describe("formatos", () => {
  it("da signo a la diferencia de goles y concuerda el número", () => {
    expect(formatGoalDifference(4)).toBe("+4");
    expect(formatGoalDifference(0)).toBe("0");
    expect(formatGoalDifference(-2)).toBe("-2");
    expect(countLabel(1, "equipo", "equipos")).toBe("1 equipo");
    expect(countLabel(18, "equipo", "equipos")).toBe("18 equipos");
  });

  it("agrupa por jugador, omite el minuto no registrado y marca penales", () => {
    const goal = (playerId: string, minute: number, penalty = false) => ({
      playerId,
      name: playerId,
      minute,
      penalty,
    });

    expect(
      formatScorers([
        goal("Pérez", 12),
        goal("López", 0, true),
        goal("Pérez", 45, true),
      ])
    ).toBe("Pérez 12', 45' (P) · López (P)");
    expect(formatScorers([goal("Ruiz", 0)])).toBe("Ruiz");
  });
});

describe("pickSeason", () => {
  it("prefiere la activa y evita mostrar borradores", () => {
    const draft = { id: "d", status: "draft" as const };
    const done = { id: "c", status: "completed" as const };
    const active = { id: "a", status: "active" as const };

    expect(pickSeason([draft, done, active])).toBe(active);
    expect(pickSeason([draft, done])).toBe(done);
    expect(pickSeason([draft])).toBe(draft);
    expect(pickSeason([])).toBeNull();
  });
});

describe("sortStandings", () => {
  it("ordena por puntos, diferencia, goles a favor y nombre", () => {
    const row = (
      teamName: string,
      points: number,
      goal_difference: number,
      goals_for: number | null
    ) => ({ teamName, points, goal_difference, goals_for });

    const sorted = sortStandings([
      row("Zorros", 6, 2, null),
      row("Águilas", 6, 2, null),
      row("Lobos", 6, 2, 5),
      row("Toros", 6, 3, 1),
      row("Pumas", 9, 0, 0),
    ]);

    expect(sorted.map((item) => item.teamName)).toEqual([
      "Pumas",
      "Toros",
      "Lobos",
      "Águilas",
      "Zorros",
    ]);
  });
});

describe("selectHighlightMatches", () => {
  it("pone el partido en juego primero y se queda en su jornada", () => {
    const result = selectHighlightMatches(
      [
        match("otra", { round_name: "Jornada 3" }),
        match("proximo", { round_name: "Jornada 2" }),
        match("vivo", { round_name: "Jornada 2", status: "in_progress" }),
      ],
      4,
      NOW
    );

    expect(result.roundName).toBe("Jornada 2");
    expect(result.matches.map((item) => item.id)).toEqual(["vivo", "proximo"]);
  });

  it("prefiere lo ya jugado a un pendiente sin fecha", () => {
    const result = selectHighlightMatches(
      [
        match("pendiente", { scheduled_at: null }),
        match("j2", {
          round_name: "Jornada 2",
          status: "completed",
          scheduled_at: null,
        }),
        match("j10", {
          round_name: "Jornada 10",
          status: "completed",
          scheduled_at: null,
        }),
      ],
      4,
      NOW
    );

    expect(result.roundName).toBe("Jornada 10");
  });

  it("no toma como próximo un programado vencido y limita a cuatro", () => {
    const vencido = match("vencido", { scheduled_at: "2026-12-01T18:00:00Z" });
    const proximos = ["1", "2", "3", "4", "5"].map((id) =>
      match(id, { round_name: "Jornada 4" })
    );

    const result = selectHighlightMatches([vencido, ...proximos], 4, NOW);

    expect(result.roundName).toBe("Jornada 4");
    expect(result.matches).toHaveLength(4);
  });

  it("acepta una liga sin partidos", () => {
    expect(selectHighlightMatches([], 4, NOW)).toEqual({
      roundName: null,
      matches: [],
    });
  });
});

describe("selectQuinielaMatches", () => {
  it("solo ofrece partidos que aún se pueden pronosticar", () => {
    const result = selectQuinielaMatches(
      [
        match("jugado", { status: "completed" }),
        match("vivo", { status: "in_progress" }),
        match("vencido", { scheduled_at: "2026-12-01T18:00:00Z" }),
        match("sin-fecha", { scheduled_at: null, round_name: "Jornada 1" }),
        match("proximo", { round_name: "Jornada 5" }),
      ],
      3,
      NOW
    );

    expect(result.roundName).toBe("Jornada 5");
    expect(result.matches.map((item) => item.id)).toEqual(["proximo"]);
  });
});

describe("pickRegistration", () => {
  it("prefiere la inscripción activa de la temporada", () => {
    const released = { status: "released", season_id: "s2", team: "x" };
    const old = { status: "active", season_id: "s1", team: "y" };
    const current = { status: "active", season_id: "s2", team: "z" };

    expect(pickRegistration([released, old, current], "s2")).toBe(current);
    expect(pickRegistration([released, old], "s2")).toBe(old);
    expect(pickRegistration([released], "s2")).toBe(released);
    expect(pickRegistration([], "s2")).toBeNull();
  });
});
