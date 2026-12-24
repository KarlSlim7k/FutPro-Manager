import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

type Result = { data: unknown; error: { code: string; message: string } | null };

const results = new Map<string, Result>();
const filters: Array<{ table: string; column: string }> = [];

vi.mock("next/navigation", () => ({ redirect: vi.fn(), notFound: vi.fn() }));

vi.mock("@/lib/permissions/league-permissions", () => ({
  getLeaguePermissions: async () => ({ canManageLeague: true }),
}));

// La tabla es un componente cliente; su server action no se ejecuta al renderizar.
vi.mock("@/app/dashboard/leagues/[slug]/seasons/[seasonSlug]/discipline/actions", () => ({
  togglePlayerSuspensionAction: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
    from: (table: string) => {
      const result = () => results.get(table) ?? { data: [], error: null };
      const chain: Record<string, unknown> = {
        select: () => chain,
        eq: (column: string) => {
          filters.push({ table, column });
          return chain;
        },
        in: () => chain,
        single: async () => result(),
        then: (resolve: (v: Result) => unknown) => resolve(result()),
      };
      return chain;
    },
  }),
}));

import SeasonDisciplinePage from "./page";

async function render() {
  const ui = await SeasonDisciplinePage({
    params: Promise.resolve({ slug: "liga", seasonSlug: "apertura" }),
  });
  return renderToStaticMarkup(ui);
}

describe("SeasonDisciplinePage", () => {
  beforeEach(() => {
    results.clear();
    filters.length = 0;
    vi.spyOn(console, "error").mockImplementation(() => {});

    results.set("leagues", { data: { id: "l-1", name: "Liga Perote", slug: "liga" }, error: null });
    results.set("seasons", { data: { id: "s-1", name: "Apertura", slug: "apertura" }, error: null });
    results.set("matches", {
      data: [{ id: "m-1", scheduled_at: "2026-09-13T16:00:00Z", status: "completed" }],
      error: null,
    });
    results.set("match_events", {
      data: [
        {
          id: "e-1",
          match_id: "m-1",
          player_id: "p-1",
          team_id: "t-1",
          event_type: "yellow_card",
          created_at: "2026-09-13T16:30:00Z",
        },
      ],
      error: null,
    });
    results.set("player_team_registrations", {
      data: [{ id: "r-1", player_id: "p-1", team_id: "t-1", jersey_number: 7, status: "active" }],
      error: null,
    });
    results.set("players", {
      data: [{ id: "p-1", full_name: "Beto Ramos", status: "active" }],
      error: null,
    });
    results.set("teams", { data: [{ id: "t-1", name: "Galaxi" }], error: null });
  });

  it("muestra jugador y equipo, y no filtra inscripciones por una columna inexistente", async () => {
    const html = await render();

    expect(html).toContain("Beto Ramos");
    expect(html).toContain("Galaxi");
    expect(html).toContain("Control disciplinario");
    expect(html).toContain("Apertura · Liga Perote");
    expect(html).not.toContain("No se pudo cargar");
    expect(
      filters.filter((f) => f.table === "player_team_registrations").map((f) => f.column)
    ).toEqual(["season_id"]);
    // Sin suspendidos la tarjeta no se pinta de alerta
    expect(html).not.toContain("border-red-200 bg-red-50");
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each(["matches", "match_events", "player_team_registrations", "players", "teams"])(
    "si falla %s avisa en vez de mostrar ceros y registra código y mensaje",
    async (table) => {
      results.set(table, { data: null, error: { code: "42703", message: "column does not exist" } });
      const html = await render();

      expect(html).toContain("No se pudo cargar el control disciplinario");
      expect(html).not.toContain("Tarjetas amarillas");
      expect(html).not.toContain("<table");
      expect(console.error).toHaveBeenCalledWith(expect.stringContaining(table), {
        code: "42703",
        message: "column does not exist",
      });
    }
  );
});
