import { beforeEach, describe, expect, it, vi } from "vitest";
import { syncOfflineMatchDataAction, type OfflineScoreToSync } from "./actions";

const LEAGUE = "11111111-1111-4111-8111-111111111111";
const EVENT = "22222222-2222-4222-8222-222222222222";
type Row = Record<string, unknown>;

const db = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  user: { id: "referee" } as { id: string } | null,
  failInsert: null as string | null,
  failSelect: null as string | null,
  recalculated: 0,
}));

/** Base en memoria con lo justo que usan las acciones. */
function from(table: string) {
  const filters: Array<(row: Row) => boolean> = [];
  let insert: Row | null = null;
  let update: Row | null = null;
  const run = () => {
    if (insert) {
      if (table === "match_events" && db.failInsert) return { data: null, error: { code: db.failInsert } };
      (db.tables[table] ??= []).push(insert);
      return { data: [insert], error: null };
    }
    if (db.failSelect === table) return { data: null, error: { code: "57014", message: "timeout" } };
    const rows = (db.tables[table] ?? []).filter((row) => filters.every((test) => test(row)));
    if (update) rows.forEach((row) => Object.assign(row, update));
    return { data: rows, error: null };
  };
  const query = {
    select: () => query,
    insert: (row: Row) => { insert = row; return query; },
    update: (row: Row) => { update = row; return query; },
    eq: (key: string, value: unknown) => { filters.push((row) => row[key] === value); return query; },
    in: (key: string, values: unknown[]) => { filters.push((row) => values.includes(row[key])); return query; },
    maybeSingle: async () => { const { data, error } = run(); return { data: data?.[0] ?? null, error }; },
    then: (resolve: (value: unknown) => unknown) => Promise.resolve(run()).then(resolve),
  };
  return query;
}

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: db.user } }) }, from }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/standings/recalculate-standings", () => ({
  recalculateStandingsForSeason: async () => { db.recalculated += 1; return { success: true }; },
}));

const event = (id = EVENT, values: Row = {}) => ({
  id,
  values: { team_id: "home", player_id: "p1", event_type: "goal", minute: "0", notes: "", ...values } as never,
});
const score: OfflineScoreToSync = {
  homeScore: 2, awayScore: 1, seenBefore: { homeScore: 0, awayScore: 0, status: "scheduled" },
};
const sync = (events: ReturnType<typeof event>[], result: OfflineScoreToSync | null = null, by = "referee") =>
  syncOfflineMatchDataAction("liga", "m1", by, { events, score: result });
const match = () => db.tables.matches[0];

describe("syncOfflineMatchDataAction", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db.user = { id: "referee" };
    db.failInsert = null;
    db.failSelect = null;
    db.recalculated = 0;
    db.tables = {
      leagues: [{ id: LEAGUE, slug: "liga" }],
      profiles: [{ id: "referee", global_role: "referee" }, { id: "otro", global_role: "viewer" }],
      league_members: [],
      seasons: [{ id: "s1", slug: "apertura", league_id: LEAGUE }],
      teams: [{ id: "home", league_id: LEAGUE }, { id: "away", league_id: LEAGUE }],
      matches: [{
        id: "m1", league_id: LEAGUE, season_id: "s1", home_team_id: "home", away_team_id: "away",
        status: "scheduled", home_score: 0, away_score: 0, referee_id: "referee",
      }],
      players: [{ id: "p1", full_name: "Ana", status: "active", league_id: LEAGUE }],
      player_team_registrations: [{ id: "r1", player_id: "p1", team_id: "home", season_id: "s1", status: "active" }],
      match_events: [],
      audit_logs: [],
    };
  });

  it("el árbitro asignado sube eventos y luego el resultado", async () => {
    const result = await sync([event()], score);
    expect(result).toEqual({ error: null, events: { [EVENT]: { status: "saved" } }, score: { status: "saved" } });
    expect(db.tables.match_events).toHaveLength(1);
    expect(db.tables.match_events[0]).toMatchObject({ id: EVENT, minute: 0, created_by: "referee" });
    expect(match()).toMatchObject({ status: "completed", home_score: 2, away_score: 1 });
    expect(db.recalculated).toBe(1);
  });

  it("reenviar lo mismo no duplica nada, aunque el partido ya esté cerrado", async () => {
    await sync([event()], score);
    const again = await sync([event()], score);
    expect(again.events[EVENT]).toEqual({ status: "saved" });
    expect(again.score).toEqual({ status: "saved" });
    expect(db.tables.match_events).toHaveLength(1);
    expect(db.recalculated).toBe(1);
  });

  it("si un evento falla, el resultado espera y nada se da por guardado", async () => {
    db.failInsert = "57014";
    const result = await sync([event()], score);
    expect(result.events[EVENT]).toEqual({ status: "failed" });
    expect(result.score).toEqual({ status: "failed" });
    expect(match().status).toBe("scheduled");
    expect(db.tables.audit_logs).toHaveLength(0);
  });

  it("una consulta caída es un fallo, no un rechazo", async () => {
    db.failSelect = "players";
    expect((await sync([event()])).events[EVENT]).toEqual({ status: "failed" });
  });

  it("aplica las mismas reglas que el formulario", async () => {
    db.tables.players[0].status = "suspended";
    const result = await sync([event(), event("no-es-uuid")]);
    expect(result.events[EVENT].status).toBe("rejected");
    expect(result.events["no-es-uuid"].status).toBe("rejected");
    expect(db.tables.match_events).toHaveLength(0);
  });

  it("no pisa un resultado que otra persona registró mientras tanto", async () => {
    Object.assign(match(), { status: "completed", home_score: 3, away_score: 3 });
    db.tables.profiles[0].global_role = "super_admin";
    const result = await sync([], score);
    expect(result.score).toEqual({
      status: "rejected",
      reason: "Alguien ya registró otro resultado para este partido (3-3).",
    });
    expect(match()).toMatchObject({ home_score: 3, away_score: 3 });
  });

  it("no acepta a quien no oficia el partido", async () => {
    db.user = { id: "otro" };
    const result = await sync([event()], score, "otro");
    expect(result.events[EVENT].status).toBe("rejected");
    expect(result.score?.status).toBe("rejected");
    expect(match().status).toBe("scheduled");
  });

  it("no sube lo capturado con otra cuenta ni sin sesión", async () => {
    expect((await sync([event()], score, "otro")).error).toContain("otra cuenta");
    db.user = null;
    expect((await sync([event()], score)).error).toContain("sesión");
    expect(db.tables.match_events).toHaveLength(0);
  });
});
