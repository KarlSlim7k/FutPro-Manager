import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ failing: null as string | null }));

const ROWS: Record<string, unknown[]> = {
  matches: [
    {
      id: "m-1", league_id: "l-1", season_id: "s-1", home_team_id: "h", away_team_id: "a",
      venue_id: null, scheduled_at: "2026-09-13T18:00:00Z", status: "completed",
      home_score: 2, away_score: 0, round_name: "Jornada 1",
    },
  ],
  match_officials: [],
  leagues: [{ id: "l-1", name: "Liga Perote", slug: "liga", status: "active" }],
  teams: [{ id: "h", name: "Halcones" }, { id: "a", name: "Lobos" }],
  league_members: [],
};

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  useRouter: () => ({ refresh() {}, push() {}, replace() {} }),
}));
vi.mock("@/app/dashboard/matches/availability/actions", () => ({
  saveRefereeAvailabilityAction: vi.fn(),
  deleteRefereeAvailabilityAction: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "u-1" } } }) },
    from: (table: string) => {
      const failed = state.failing === table;
      const result = {
        data: failed ? null : (ROWS[table] ?? []),
        error: failed ? { code: "500", message: "caída" } : null,
      };
      const chain: Record<string, unknown> = {
        select: () => chain,
        eq: () => chain,
        in: () => chain,
        order: () => chain,
        then: (resolve: (value: unknown) => unknown) => resolve(result),
      };
      return chain;
    },
  }),
}));

import MatchesHubPage from "./page";

async function render() {
  return renderToStaticMarkup(await MatchesHubPage());
}

describe("MatchesHubPage", () => {
  beforeEach(() => {
    state.failing = null;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("lista los partidos asignados sin la insignia repetida y con importes con separador", async () => {
    const html = await render();

    expect(html).toContain("Halcones 2, Lobos 0");
    expect(html).not.toContain("Árbitro asignado");
    expect(html).toContain("$400 MXN");
    // Partido finalizado sin sede: no se señala lo que falta.
    expect(html).not.toContain("Sin sede asignada");
  });

  it.each(["matches", "match_officials"])(
    "si falla %s muestra el aviso en lugar de la lista y las cifras",
    async (table) => {
      state.failing = table;
      const html = await render();

      expect(html).toContain("No se pudieron cargar tus partidos asignados");
      expect(html).not.toContain("Mis partidos asignados");
      expect(html).not.toContain("Estimación de honorarios");
      expect(html).not.toContain("MXN");
      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining("Partidos asignados"),
        { code: "500", message: "caída" }
      );
    }
  );
});
