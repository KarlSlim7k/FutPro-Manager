import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AuditPagination, buildAuditPageHref, parseAuditPage } from "./audit-pagination";

describe("parseAuditPage", () => {
  it("acepta enteros desde 1", () => {
    expect(parseAuditPage("1")).toBe(1);
    expect(parseAuditPage("12")).toBe(12);
  });

  it("cualquier otro valor es la primera página", () => {
    for (const value of [undefined, "", "0", "-2", "1.5", "2e3", "0x10", " 3", "abc", "9".repeat(30)]) {
      expect(parseAuditPage(value)).toBe(1);
    }
    expect(parseAuditPage(["2", "3"])).toBe(1);
  });
});

describe("buildAuditPageHref", () => {
  it("conserva los filtros y omite los vacíos y la página 1", () => {
    const filters = { action: "match.updated", q: "gol & penal", from: undefined };
    expect(buildAuditPageHref("/dashboard/audit", filters, 3)).toBe(
      "/dashboard/audit?action=match.updated&q=gol+%26+penal&page=3"
    );
    expect(buildAuditPageHref("/dashboard/audit", filters, 1)).toBe(
      "/dashboard/audit?action=match.updated&q=gol+%26+penal"
    );
    expect(buildAuditPageHref("/dashboard/audit", {}, 1)).toBe("/dashboard/audit");
  });
});

describe("AuditPagination", () => {
  const render = (page: number, total: number) =>
    renderToStaticMarkup(
      <AuditPagination basePath="/dashboard/audit" filters={{}} page={page} total={total} />
    );

  it("no aparece si todo cabe en una página", () => {
    expect(render(1, 50)).toBe("");
  });

  it("muestra solo los enlaces que llevan a algún lado", () => {
    expect(render(1, 51)).toContain("Siguiente");
    expect(render(1, 51)).not.toContain("Anterior");
    expect(render(2, 51)).toContain("Anterior");
    expect(render(2, 51)).not.toContain("Siguiente");
    expect(render(2, 51)).toContain("Página 2 de 2");
  });
});
