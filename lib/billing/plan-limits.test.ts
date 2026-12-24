import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, it, expect } from "vitest";
import {
  getPlanLimits,
  isWithinLimit,
  PLAN_LIMITS_CATALOG,
  verifyLeagueCreationLimit,
  verifySeasonCreationLimit,
  verifyTeamCreationLimit,
} from "./plan-limits";

type Row = Record<string, unknown>;

/** Base de datos en memoria: aplica de verdad los filtros eq / neq / in que pide el código. */
function fakeDb(tables: Record<string, Row[]>, failing?: string) {
  return {
    from(table: string) {
      let rows = tables[table] ?? [];
      const error = failing === table ? { message: "sin conexión" } : null;
      const list = () => ({ data: error ? null : rows, count: error ? null : rows.length, error });
      const query = {
        select: () => query,
        eq: (key: string, value: unknown) => ((rows = rows.filter((r) => r[key] === value)), query),
        neq: (key: string, value: unknown) => ((rows = rows.filter((r) => r[key] !== value)), query),
        in: (key: string, values: unknown[]) => ((rows = rows.filter((r) => values.includes(r[key]))), query),
        maybeSingle: async () => ({ data: error ? null : (rows[0] ?? null), error }),
        then: (resolve: (value: ReturnType<typeof list>) => unknown) => resolve(list()),
      };
      return query;
    },
  } as unknown as SupabaseClient;
}

const plan = (slug: string, league_id = "l1", status = "active") => ({ league_id, status, plan: { slug } });
const teams = (n: number, status = "active") => Array.from({ length: n }, () => ({ league_id: "l1", status }));
const season = (status: string) => ({ league_id: "l1", status });

describe("plan catalog", () => {
  it("uses the free plan when the slug is missing or unknown", () => {
    expect(getPlanLimits(null)).toBe(PLAN_LIMITS_CATALOG.gratis);
    expect(getPlanLimits("plan_inexistente")).toBe(PLAN_LIMITS_CATALOG.gratis);
    expect(PLAN_LIMITS_CATALOG.gratis).toMatchObject({ maxTeams: 20, maxActiveSeasons: 1 });
  });

  it("never gives a paid plan less than the previous one", () => {
    const { gratis, basico, pro, elite } = PLAN_LIMITS_CATALOG;
    for (const key of ["maxTeams", "maxActiveSeasons"] as const) {
      expect(basico[key]).toBeGreaterThan(gratis[key]);
      expect(pro[key]).toBeGreaterThan(basico[key]);
      expect(elite[key]).toBe(-1);
    }
  });

  it("checks the upper bound and treats -1 as unlimited", () => {
    expect(isWithinLimit(9, 10)).toBe(true);
    expect(isWithinLimit(10, 10)).toBe(false);
    expect(isWithinLimit(10000, -1)).toBe(true);
  });
});

describe("verifyTeamCreationLimit", () => {
  it("allows team number 20 and blocks number 21 on the free plan", async () => {
    expect((await verifyTeamCreationLimit(fakeDb({ teams: teams(19) }), "l1")).allowed).toBe(true);
    const blocked = await verifyTeamCreationLimit(fakeDb({ teams: teams(20) }), "l1");
    expect(blocked).toMatchObject({ allowed: false, currentCount: 20, maxAllowed: 20 });
    expect(blocked.message).toContain("límite de 20 equipos");
  });

  it("does not count archived teams", async () => {
    const db = fakeDb({ teams: [...teams(19), ...teams(5, "archived")] });
    expect((await verifyTeamCreationLimit(db, "l1")).allowed).toBe(true);
  });

  it("checks a whole import at once and says how many still fit", async () => {
    const db = fakeDb({ teams: teams(18) });
    expect((await verifyTeamCreationLimit(db, "l1", 2)).allowed).toBe(true);
    const blocked = await verifyTeamCreationLimit(db, "l1", 3);
    expect(blocked.allowed).toBe(false);
    expect(blocked.message).toContain("Solo puedes agregar 2 más");
  });

  it("allows archived-only additions when the plan is full", async () => {
    expect((await verifyTeamCreationLimit(fakeDb({ teams: teams(20) }), "l1", 0)).allowed).toBe(true);
  });

  it("uses the limit of the paid plan", async () => {
    const db = fakeDb({ teams: teams(20), league_subscriptions: [plan("pro")] });
    expect(await verifyTeamCreationLimit(db, "l1")).toMatchObject({ allowed: true, maxAllowed: 100 });
  });
});

describe("verifySeasonCreationLimit", () => {
  it.each(["draft", "upcoming", "active"])("blocks a second tournament when the first is %s", async (status) => {
    const result = await verifySeasonCreationLimit(fakeDb({ seasons: [season(status)] }), "l1");
    expect(result.allowed).toBe(false);
    expect(result.message).toContain("incluye un torneo");
  });

  it("allows the first tournament, and a new one when the others are over", async () => {
    expect((await verifySeasonCreationLimit(fakeDb({}), "l1")).allowed).toBe(true);
    const db = fakeDb({ seasons: [season("completed"), season("archived")] });
    expect((await verifySeasonCreationLimit(db, "l1")).allowed).toBe(true);
  });

  it("allows it on a paid plan, but not once that plan is cancelled", async () => {
    const seasons = [season("active")];
    const paid = fakeDb({ seasons, league_subscriptions: [plan("pro")] });
    const cancelled = fakeDb({ seasons, league_subscriptions: [plan("pro", "l1", "cancelled")] });
    expect((await verifySeasonCreationLimit(paid, "l1")).allowed).toBe(true);
    expect((await verifySeasonCreationLimit(cancelled, "l1")).allowed).toBe(false);
  });

  it.each(["league_subscriptions", "seasons"])("fails instead of guessing when %s cannot be read", async (table) => {
    await expect(verifySeasonCreationLimit(fakeDb({}, table), "l1")).rejects.toBeTruthy();
  });
});

describe("verifyLeagueCreationLimit", () => {
  const league = (id: string, status = "active") => ({ id, created_by: "u1", status });

  it("allows the first league and blocks a second free one", async () => {
    expect((await verifyLeagueCreationLimit(fakeDb({}), "u1")).allowed).toBe(true);
    expect((await verifyLeagueCreationLimit(fakeDb({ leagues: [league("l1", "draft")] }), "u1")).allowed).toBe(false);
  });

  it("ignores archived leagues, paid leagues and leagues of other people", async () => {
    const db = fakeDb({
      leagues: [league("l1"), league("l2", "archived"), { id: "l3", created_by: "u2", status: "active" }],
      league_subscriptions: [plan("pro")],
    });
    expect((await verifyLeagueCreationLimit(db, "u1")).allowed).toBe(true);
  });

  it("does not limit super admins", async () => {
    const db = fakeDb({ leagues: [league("l1")], profiles: [{ id: "u1", global_role: "super_admin" }] });
    expect((await verifyLeagueCreationLimit(db, "u1")).allowed).toBe(true);
  });
});
