import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/search/global-search-trigger", () => ({
  GlobalSearchTrigger: () => <button type="button">Buscar</button>,
}));

import { PublicLeagueHeader } from "./public-league-header";

const base = { name: "Liga Perote", slug: "perote", description: null };

describe("PublicLeagueHeader", () => {
  it("liga activa: texto discreto, sin píldora", () => {
    const html = renderToStaticMarkup(
      <PublicLeagueHeader league={{ ...base, status: "active" }} />
    );
    expect(html).toContain("Liga activa");
    expect(html).not.toContain("rounded-full");
    expect(html).toContain("Liga Perote");
  });

  it.each([
    ["draft", "Estado: Borrador"],
    ["archived", "Estado: Archivada"],
    ["inactive", "Estado: Inactiva"],
  ] as const)("estado %s sale en español", (status, text) => {
    const html = renderToStaticMarkup(<PublicLeagueHeader league={{ ...base, status }} />);
    expect(html).toContain(text);
    expect(html).not.toContain(`Estado: ${status}`);
  });

  it("conserva la imagen del banner con un velo plano", () => {
    const html = renderToStaticMarkup(
      <PublicLeagueHeader league={{ ...base, status: "active" }} />
    );
    expect(html).toContain("league-banner-default");
    expect(html).toContain("bg-pub-deep/80");
    expect(html).not.toMatch(/gradient|shadow-xl/);
  });
});
