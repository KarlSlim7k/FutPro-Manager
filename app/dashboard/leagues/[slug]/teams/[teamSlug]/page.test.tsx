import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TeamDetailPage from "./page";

const state = vi.hoisted(() => ({ managedTeamIds: [] as string[] }));

vi.mock("next/navigation", () => ({ notFound: vi.fn(), redirect: vi.fn() }));
vi.mock("@/app/dashboard/leagues/[slug]/teams/[teamSlug]/media/actions", () => ({
  updateTeamLogoAction: vi.fn(),
}));
vi.mock("@/lib/permissions/league-permissions", () => ({
  getLeaguePermissions: vi.fn(async () => ({ canManageLeague: false, managedTeamIds: state.managedTeamIds })),
  canManageTeam: (permissions: { managedTeamIds: string[] }, id: string) =>
    permissions.managedTeamIds.includes(id),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
    from: (table: string) => {
      const data =
        table === "leagues"
          ? { id: "l1", name: "Primera", slug: "liga" }
          : {
              id: "t1",
              name: "Galaxi",
              slug: "galaxi",
              status: "active",
              logo_url: null,
              primary_color: null,
              secondary_color: null,
              founded_year: null,
              created_at: "2026-01-01T00:00:00Z",
            };
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data, error: null }),
      };
      return query;
    },
  })),
}));

const base = "/dashboard/leagues/liga";
const sections = [
  `${base}/teams/galaxi/roster`,
  `${base}/players`,
  `${base}/teams/galaxi/tactics`,
  `${base}/teams/galaxi/callups`,
  `${base}/teams/galaxi/cooperacha`,
  `${base}/teams/galaxi/staff`,
  `${base}/matches`,
];

async function render() {
  return renderToStaticMarkup(
    await TeamDetailPage({ params: Promise.resolve({ slug: "liga", teamSlug: "galaxi" }) })
  );
}

describe("secciones de la página del equipo", () => {
  beforeEach(() => {
    state.managedTeamIds = [];
  });

  it("enlaza cada destino una sola vez y sin permiso no ofrece editar", async () => {
    const html = await render();
    for (const href of sections) expect(html.split(`href="${href}"`)).toHaveLength(2);
    expect(html).not.toContain(`href="${base}/teams/galaxi/edit"`);
  });

  it("con permiso sobre el equipo muestra Editar equipo", async () => {
    state.managedTeamIds = ["t1"];
    expect(await render()).toContain(`href="${base}/teams/galaxi/edit"`);
  });
});
