import { describe, expect, it } from "vitest";
import { isOverdue, overdueCutoffIso, pendingResultsScope } from "./pending-results";

const now = new Date("2026-12-23T18:00:00Z");

describe("partidos vencidos", () => {
  it("da 3 horas de margen antes de considerarlos sin resultado", () => {
    expect(overdueCutoffIso(now)).toBe("2026-12-23T15:00:00.000Z");
    expect(isOverdue("2026-12-23T14:59:00Z", now)).toBe(true);
    expect(isOverdue("2026-12-23T15:00:00Z", now)).toBe(false);
    expect(isOverdue("2026-12-23T17:00:00Z", now)).toBe(false);
  });

  it("compara instantes, no textos con distinta zona", () => {
    expect(isOverdue("2026-12-23T08:30:00-06:00", now)).toBe(true);
    expect(isOverdue("2026-12-23T09:30:00-06:00", now)).toBe(false);
  });
});

describe("alcance de partidos sin resultado", () => {
  it("super admin ve todas las ligas", () => {
    expect(pendingResultsScope({ isSuperAdmin: true, userId: "u1", adminLeagueIds: [] })).toEqual({
      kind: "all",
    });
  });

  it("sin ligas que administrar, solo sus partidos como árbitro", () => {
    expect(pendingResultsScope({ isSuperAdmin: false, userId: "u1", adminLeagueIds: [] })).toEqual({
      kind: "referee",
    });
  });

  it("administrador de liga: sus ligas y sus partidos asignados", () => {
    expect(
      pendingResultsScope({ isSuperAdmin: false, userId: "u1", adminLeagueIds: ["a", "b"] })
    ).toEqual({ kind: "referee-or-leagues", filter: "referee_id.eq.u1,league_id.in.(a,b)" });
  });
});
