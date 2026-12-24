import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanupOrphanMediaAction } from "./actions";

const state = vi.hoisted(() => ({
  filters: [] as unknown[][],
  teamsError: null as { code: string; message: string } | null,
  players: [] as Array<{ photo_url: string | null }>,
  failPlayersFrom: null as number | null,
  maxRows: 1000,
  uploads: null as Array<{ id: string; bucket: string; path: string }> | null,
  orders: [] as string[],
  ranges: [] as Array<[string, number, number]>,
  removed: [] as string[],
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/audit/create-audit-log", () => ({ createAuditLog: vi.fn() }));
vi.mock("@/lib/permissions/league-permissions", () => ({
  getLeaguePermissions: vi.fn(async () => ({ canManageLeague: true })),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
    storage: {
      from: () => ({
        remove: async (paths: string[]) => {
          state.removed.push(...paths);
          return { error: null };
        },
      }),
    },
    from: (table: string) => {
      let range: [number, number] | null = null;
      // Como la API: respeta el rango pedido y nunca pasa de su máximo de filas
      const page = <T,>(rows: T[]) => {
        const [from, to] = range ?? [0, rows.length];
        return rows.slice(from, Math.min(to + 1, from + state.maxRows));
      };
      const result = () => {
        if (table === "leagues") return { data: { id: "l1", slug: "liga", logo_url: null }, error: null };
        if (table === "teams") {
          if (state.teamsError) return { data: null, error: state.teamsError };
          return { data: page([{ logo_url: "https://cdn/a/en-uso.png" }]), error: null };
        }
        if (table === "players") {
          if (state.failPlayersFrom === range?.[0]) return { data: null, error: { code: "XX000", message: "boom" } };
          return { data: page(state.players), error: null };
        }
        return {
          data: state.uploads ?? [
            { id: "m1", bucket: "league-media", path: "a/en-uso.png" },
            { id: "m2", bucket: "league-media", path: "a/viejo.png" },
            ...(state.players.length ? [{ id: "m3", bucket: "league-media", path: "a/ultimo.png" }] : []),
          ],
          error: null,
        };
      };
      const query: Record<string, unknown> = {
        select: () => query,
        delete: () => query,
        eq: () => query,
        lt: () => query,
        order: (column: string) => {
          state.orders.push(`${table}.${column}`);
          return query;
        },
        range: (from: number, to: number) => {
          range = [from, to];
          state.ranges.push([table, from, to]);
          return query;
        },
        in: (...args: unknown[]) => {
          state.filters.push(args);
          return query;
        },
        maybeSingle: async () => result(),
        then: (resolve: (value: unknown) => unknown) => Promise.resolve(result()).then(resolve),
      };
      return query;
    },
  })),
}));

const run = () => cleanupOrphanMediaAction("liga", { success: false, message: null });

describe("borrar archivos sin usar", () => {
  beforeEach(() => {
    state.filters = [];
    state.removed = [];
    state.teamsError = null;
    state.players = [];
    state.failPlayersFrom = null;
    state.maxRows = 1000;
    state.uploads = null;
    state.orders = [];
    state.ranges = [];
    vi.restoreAllMocks();
  });

  it("solo revisa logos y fotos, nunca la galería, y conserva lo que está en uso", async () => {
    const res = await run();
    expect(state.filters).toContainEqual(["entity_type", ["league", "team", "player"]]);
    expect(state.removed).toEqual(["a/viejo.png"]);
    expect(res.success).toBe(true);
  });

  it("no borra nada si no puede saber qué está en uso", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    state.teamsError = { code: "XX000", message: "boom" };
    const res = await run();
    expect(state.removed).toEqual([]);
    expect(res).toMatchObject({ success: false });
    expect(res.message).toContain("No se borró nada");
  });

  const withPlayers = (total: number) =>
    Array.from({ length: total }, (_, index) => ({
      photo_url: index === total - 1 ? "https://cdn/a/ultimo.png" : null,
    }));

  it("con 1,001 jugadores conserva la foto del último", async () => {
    state.players = withPlayers(1001);
    const res = await run();
    expect(state.ranges.filter(([table]) => table === "players")).toEqual([
      ["players", 0, 999],
      ["players", 1000, 1999],
      ["players", 1001, 2000],
    ]);
    expect(state.orders).toEqual(expect.arrayContaining(["players.id", "teams.id"]));
    expect(state.removed).toEqual(["a/viejo.png"]);
    expect(res.success).toBe(true);
  });

  it("no borra ninguna foto en uso si la API devuelve como mucho 500 filas", async () => {
    state.maxRows = 500;
    state.players = Array.from({ length: 1001 }, (_, index) => ({
      photo_url: `https://cdn/a/jugador-${index}.png`,
    }));
    state.uploads = [
      ...state.players.map((_, index) => ({
        id: `p${index}`,
        bucket: "league-media",
        path: `a/jugador-${index}.png`,
      })),
      { id: "m2", bucket: "league-media", path: "a/viejo.png" },
    ];
    const res = await run();
    expect(state.ranges.filter(([table]) => table === "players").map(([, from]) => from)).toEqual([
      0, 500, 1000, 1001,
    ]);
    expect(state.removed).toEqual(["a/viejo.png"]);
    expect(res.success).toBe(true);
  });

  it("no borra nada si falla la segunda página", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    state.players = withPlayers(1001);
    state.failPlayersFrom = 1000;
    const res = await run();
    expect(state.removed).toEqual([]);
    expect(res).toMatchObject({ success: false });
    expect(res.message).toContain("No se borró nada");
  });
});
