import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPublicStats } from "./get-public-stats";

function mockClient(rpcResult: object, counts = [2, 8, 24], countError: object | null = null) {
  const queries: Array<Record<"select" | "eq" | "neq", ReturnType<typeof vi.fn>>> = [];
  const client = {
    rpc: vi.fn().mockResolvedValue(rpcResult),
    from: vi.fn((_table: string) => {
      void _table;
      const result = Promise.resolve({ count: counts[queries.length], error: countError });
      const query = Object.assign(result, { select: vi.fn(), eq: vi.fn(), neq: vi.fn() });
      query.select.mockReturnValue(query);
      query.eq.mockReturnValue(query);
      query.neq.mockReturnValue(query);
      queries.push(query);
      return query;
    }),
  };
  return { client: client as unknown as SupabaseClient, from: client.from, queries };
}

describe("public home stats", () => {
  it("uses the aggregate when available", async () => {
    const stats = { leagues: 2, teams: 8, finishedMatches: 24 };
    const { client, from } = mockClient({ data: stats, error: null });
    expect(await getPublicStats(client)).toEqual(stats);
    expect(from).not.toHaveBeenCalled();
  });

  it.each(["PGRST202", "42883"])("counts active public leagues when the RPC is missing (%s)", async (code) => {
    const { client, from, queries } = mockClient({ data: null, error: { code } });
    expect(await getPublicStats(client)).toEqual({ leagues: 2, teams: 8, finishedMatches: 24 });
    expect(from.mock.calls.map((args) => args[0])).toEqual(["leagues", "teams", "matches"]);
    expect(queries[0].eq).toHaveBeenCalledWith("is_public", true);
    expect(queries[0].eq).toHaveBeenCalledWith("status", "active");
    for (const query of queries.slice(1)) {
      expect(query.select).toHaveBeenCalledWith("id, leagues!inner(id)", { count: "exact", head: true });
      expect(query.eq).toHaveBeenCalledWith("leagues.is_public", true);
      expect(query.eq).toHaveBeenCalledWith("leagues.status", "active");
    }
    expect(queries[1].neq).toHaveBeenCalledWith("status", "archived");
    expect(queries[2].eq).toHaveBeenCalledWith("status", "completed");
  });

  it("keeps zero counts for a genuinely empty database", async () => {
    const { client } = mockClient({ data: null, error: { code: "PGRST202" } }, [0, 0, 0]);
    expect(await getPublicStats(client)).toEqual({ leagues: 0, teams: 0, finishedMatches: 0 });
  });

  it("propagates connectivity errors instead of showing empty stats", async () => {
    const error = { code: "", message: "TypeError: fetch failed" };
    const { client, from } = mockClient({ data: null, error });
    await expect(getPublicStats(client)).rejects.toEqual(error);
    expect(from).not.toHaveBeenCalled();
  });

  it("propagates fallback query failures", async () => {
    const error = { code: "42501", message: "permission denied" };
    const { client } = mockClient({ data: null, error: { code: "PGRST202" } }, [0, 0, 0], error);
    await expect(getPublicStats(client)).rejects.toEqual(error);
  });
});
