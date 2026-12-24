import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ failing: null as string | null }));

const ROWS: Record<string, unknown[]> = {
  leagues: [{ id: "l-1", name: "Liga Perote", slug: "liga" }],
  matches: [
    {
      id: "m-1", league_id: "l-1", season_id: "s-1", home_team_id: "h", away_team_id: "a",
      venue_id: null, scheduled_at: "2026-09-13T18:00:00Z", status: "scheduled", home_score: 0,
      away_score: 0, round_name: "Jornada 1", created_at: "2026-09-01T18:00:00Z", referee_id: null,
    },
  ],
  seasons: [{ id: "s-1", name: "Apertura" }],
  teams: [{ id: "h", name: "Halcones" }],
};

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  notFound: vi.fn(),
  useRouter: () => ({ refresh() {}, push() {}, replace() {} }),
}));
vi.mock("@/components/offline/offline-status-banner", () => ({ OfflineStatusBanner: () => null }));
vi.mock("@/lib/permissions/league-permissions", () => ({
  getLeaguePermissions: async () => ({
    canManageLeague: true,
    canManageMatches: true,
    canViewRefereeAssignments: true,
    canAssignReferees: true,
    leagueRole: "league_admin",
    staffTeamIds: [],
    assignedMatchIds: [],
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "u-1" } } }) },
    from: (table: string) => {
      const failed = state.failing === table;
      const error = failed ? { code: "500", message: "caída" } : null;
      const rows = failed ? null : (ROWS[table] ?? []);
      const chain: Record<string, unknown> = {
        select: () => chain,
        eq: () => chain,
        in: () => chain,
        order: () => chain,
        limit: () => chain,
        maybeSingle: async () => ({ data: rows?.[0] ?? null, error }),
        then: (resolve: (value: unknown) => unknown) => resolve({ data: rows, error }),
      };
      return chain;
    },
  }),
}));

import MatchDetailPage from "./page";

async function render() {
  return renderToStaticMarkup(
    await MatchDetailPage({ params: Promise.resolve({ slug: "liga", matchId: "m-1" }) })
  );
}

describe("MatchDetailPage: cuerpo arbitral", () => {
  beforeEach(() => {
    state.failing = null;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("muestra la tarjeta cuando carga", async () => {
    const html = await render();
    expect(html).toContain("Sin árbitro asignado");
    expect(html).toContain("Guardar cuerpo arbitral");
  });

  it("si falla match_officials no dice que está sin asignar ni deja guardar vacío", async () => {
    state.failing = "match_officials";
    const html = await render();

    expect(html).toContain("No se pudo cargar el cuerpo arbitral");
    expect(html).not.toContain("Sin árbitro asignado");
    expect(html).not.toContain("Sin asignar");
    expect(html).not.toContain("Guardar cuerpo arbitral");
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("Detalle de partido"),
      { code: "500", message: "caída" }
    );
  });
});
