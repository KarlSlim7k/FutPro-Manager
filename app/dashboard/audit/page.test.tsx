import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({
  range: vi.fn(),
  limit: vi.fn(),
  result: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`redirect:${url}`);
  }),
}));

vi.mock("next/navigation", () => ({ redirect: calls.redirect }));
vi.mock("@/app/dashboard/audit/actions", () => ({ getGlobalAuditStatsAction: async () => null }));
vi.mock("@/components/audit/global-audit-retention", () => ({ GlobalAuditRetention: () => null }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "admin-1" } } }) },
    from: (table: string) => {
      const chain: Record<string, unknown> = {
        select: () => chain,
        eq: () => chain,
        in: () => chain,
        gte: () => chain,
        lte: () => chain,
        order: () => chain,
        range: (from: number, to: number) => {
          calls.range(from, to);
          return chain;
        },
        limit: (n: number) => {
          calls.limit(n);
          return chain;
        },
        maybeSingle: async () => ({ data: { global_role: "super_admin" } }),
        then: (resolve: (v: unknown) => unknown) =>
          resolve(table === "audit_logs" ? calls.result() : { data: [], error: null }),
      };
      return chain;
    },
  }),
}));

import GlobalAuditPage from "./page";

const log = (i: number) => ({
  id: `log-${i}`,
  league_id: null,
  actor_id: null,
  action: "match.updated",
  entity_type: "match",
  entity_id: null,
  metadata: { n: i },
  created_at: "2026-01-02T00:00:00Z",
});
const logs = (n: number) => Array.from({ length: n }, (_, i) => log(i));

async function render(sp: Record<string, string>) {
  const ui = await GlobalAuditPage({ searchParams: Promise.resolve(sp) });
  return renderToStaticMarkup(ui);
}

describe("GlobalAuditPage, paginación", () => {
  beforeEach(() => vi.clearAllMocks());

  it("pide 50 registros de la página, muestra el total real y conserva filtros", async () => {
    calls.result.mockReturnValue({ data: logs(50), error: null, count: 230 });
    const html = await render({ page: "2", action: "match.updated" });

    expect(calls.range).toHaveBeenCalledWith(50, 99);
    expect(html).toContain("230 registros");
    expect(html).toContain("Página 2 de 5");
    expect(html).toContain('href="/dashboard/audit?action=match.updated"');
    expect(html).toContain('href="/dashboard/audit?action=match.updated&amp;page=3"');
    // El CSV no depende de la página.
    expect(html).toContain('href="/dashboard/audit/export?action=match.updated"');
    expect(html).toContain("Partido actualizado");
  });

  it("con búsqueda pagina lo que coincide y avisa si quedaron registros sin revisar", async () => {
    calls.result.mockReturnValue({ data: logs(60), error: null, count: 1500 });
    const html = await render({ page: "2", q: "match" });

    expect(calls.limit).toHaveBeenCalledWith(1000);
    expect(calls.range).not.toHaveBeenCalled();
    expect(html).toContain("60 registros");
    expect(html).toContain("revisa solo los 60");
    expect(html).toContain("Página 2 de 2");
  });

  it("una página fuera del total regresa a la primera", async () => {
    calls.result.mockReturnValue({ data: null, error: { code: "PGRST103" }, count: null });
    await expect(render({ page: "99", entityType: "match" })).rejects.toThrow(
      "redirect:/dashboard/audit?entityType=match"
    );
  });
});
