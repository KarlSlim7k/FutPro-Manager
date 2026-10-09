import { describe, expect, it, vi } from "vitest";
import { getHomeData } from "./get-home-data";

const { createPublicClient, getPublicStats } = vi.hoisted(() => ({
  createPublicClient: vi.fn(),
  getPublicStats: vi.fn(),
}));
vi.mock("@/lib/supabase/public", () => ({ createPublicClient }));
vi.mock("./get-public-stats", () => ({ getPublicStats }));

describe("home public data", () => {
  it("features an existing public league when the municipal demo is absent", async () => {
    getPublicStats.mockResolvedValue({ leagues: 1, teams: 4, finishedMatches: 8 });
    createPublicClient.mockReturnValue({ from(table: string) {
      let isDemo = false;
      const query = {
        select: () => query,
        eq: (column: string) => { if (column === "slug") isDemo = true; return query; },
        order: () => query,
        limit: () => query,
        maybeSingle: () => query,
        then(resolve: (result: object) => void) {
          resolve({ data: isDemo ? null : table === "leagues" ? [{ id: "league-1", name: "Primera A", slug: "primera-a" }] : [], error: null });
        },
      };
      return query;
    } });
    const data = await getHomeData();
    expect(data.unavailable).toBe(false);
    expect(data.demoSlug).toBe("primera-a");
    expect(data.stats.leagueNames).toEqual(["Primera A"]);
  });

  it("marks outages instead of linking to an unavailable demo", async () => {
    createPublicClient.mockImplementation(() => { throw new Error("fetch failed"); });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const data = await getHomeData();
      expect(data.unavailable).toBe(true);
      expect(data.demoSlug).toBeNull();
      expect(log).toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });
});
