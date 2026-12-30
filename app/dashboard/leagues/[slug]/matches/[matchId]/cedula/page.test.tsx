import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ failing: null as string | null }));

const ROWS: Record<string, unknown[]> = {
  leagues: [{ id: "l-1", name: "Liga Perote", slug: "liga", logo_url: null, city: null, region: null }],
  matches: [
    {
      id: "abcdef12-0000", league_id: "l-1", season_id: "s-1", home_team_id: "h", away_team_id: "a",
      venue_id: null, referee_id: "u-1", scheduled_at: "2026-09-13T18:00:00Z", status: "scheduled",
      home_score: 0, away_score: 0, round_name: "Jornada 1", home_penalty_score: null,
      away_penalty_score: null,
    },
  ],
  seasons: [{ id: "s-1", name: "Apertura" }],
  teams: [{ id: "h", name: "Halcones" }, { id: "a", name: "Lobos" }],
  profiles: [{ id: "u-1", full_name: "Juan Pérez" }],
  player_team_registrations: [{ id: "r-1", player_id: "p-1", team_id: "h", jersey_number: 1 }],
  players: [{ id: "p-1", full_name: "Luis Ortega" }],
  match_events: [],
  match_officials: [],
};

vi.mock("next/navigation", () => ({ redirect: vi.fn(), notFound: vi.fn() }));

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
        maybeSingle: async () => ({ data: rows?.[0] ?? null, error }),
        then: (resolve: (value: unknown) => unknown) => resolve({ data: rows, error }),
      };
      return chain;
    },
  }),
}));

import MatchCedulaPage from "./page";

async function render() {
  return renderToStaticMarkup(
    await MatchCedulaPage({ params: Promise.resolve({ slug: "liga", matchId: "abcdef12-0000" }) })
  );
}

describe("MatchCedulaPage", () => {
  beforeEach(() => {
    state.failing = null;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("no avisa cuando todo carga", async () => {
    expect(await render()).not.toContain("La cédula está incompleta");
    expect(console.error).not.toHaveBeenCalled();
  });

  it("carga el logo externo de la liga sin pasar por el optimizador", async () => {
    const url = "https://fotos.example.test/liga.png";
    const league = ROWS.leagues[0] as { logo_url: string | null };
    league.logo_url = url;
    const logo = (await render()).match(/<img[^>]*alt="Liga Perote"[^>]*>/)![0];
    league.logo_url = null;

    expect(logo).toContain(`src="${url}"`);
    expect(logo).toContain('width="56"');
    // Se imprime: no puede quedar pendiente de carga.
    expect(logo).toContain('loading="eager"');
  });

  it.each([
    "player_team_registrations",
    "players",
    "match_events",
    "match_officials",
    "profiles",
    "teams",
    "seasons",
  ])("avisa, también en papel, si falla %s", async (table) => {
    state.failing = table;
    const html = await render();

    expect(html).toContain("La cédula está incompleta");
    expect(html).toContain("Recarga la página antes de imprimir");
    // Ningún contenedor del aviso lo oculta al imprimir.
    const beforeNotice = html.slice(0, html.indexOf("La cédula está incompleta"));
    expect(beforeNotice.slice(beforeNotice.lastIndexOf("<div class="))).not.toContain("print:hidden");
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("Cédula arbitral"),
      { code: "500", message: "caída" }
    );
  });
});
