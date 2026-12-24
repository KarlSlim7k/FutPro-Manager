import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AuditLogFilters } from "./audit-log-filters";
import { AuditLogTable } from "./audit-log-table";
import { GlobalAuditFilters } from "./global-audit-filters";
import { GlobalAuditTable } from "./global-audit-table";

const log = {
  id: "log-1",
  actor_id: null,
  action: "match.updated",
  entity_type: "match",
  entity_id: "abcdef12-0000-0000-0000-000000000000",
  metadata: { motivo: "cambio de horario" },
  created_at: "2026-01-02T18:00:00Z",
  actorDisplayName: "Ana",
};

describe("auditoría en móvil: tarjeta compacta", () => {
  it("liga: resumen en una línea y detalles cerrados", () => {
    const html = renderToStaticMarkup(<AuditLogTable logs={[log]} />);
    expect(html).toContain("Ana · Partido");
    expect(html).toContain("Ver detalles");
    expect(html).toContain('<details class="group -mb-3">');
    expect(html).not.toContain("<details open");
  });

  it("global: incluye la liga y no ofrece detalles si no los hay", () => {
    const html = renderToStaticMarkup(
      <GlobalAuditTable
        logs={[{ ...log, metadata: {}, leagueName: "Liga Perote", leagueSlug: "perote" }]}
      />
    );
    expect(html).toContain("Ana · Partido · Liga Perote");
    expect(html).not.toContain("Ver detalles");
  });
});

describe("auditoría en móvil: filtros plegados", () => {
  const openDetails = /<details open=""/;

  it("cerrados sin filtros y abiertos con alguno", () => {
    expect(renderToStaticMarkup(<GlobalAuditFilters />)).not.toMatch(openDetails);
    expect(renderToStaticMarkup(<GlobalAuditFilters currentLeagueId="l-1" />)).toMatch(openDetails);
    expect(renderToStaticMarkup(<AuditLogFilters slug="perote" />)).not.toMatch(openDetails);
    expect(renderToStaticMarkup(<AuditLogFilters slug="perote" currentQuery="gol" />)).toMatch(
      openDetails
    );
  });
});
