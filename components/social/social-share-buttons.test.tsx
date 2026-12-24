import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SocialShareButtons } from "./social-share-buttons";
import { MatchShareCard } from "./match-share-card";

describe("SocialShareButtons", () => {
  it("compact: ícono lucide en vez de emoji y texto 'Copiar'", () => {
    const html = renderToStaticMarkup(<SocialShareButtons shareText="Hola" variant="compact" />);
    expect(html).not.toContain("💬");
    expect(html).toContain("<svg");
    expect(html).toContain("WhatsApp");
    expect(html).toContain("Copiar");
    expect(html).not.toContain("¡");
  });

  it("full: sin emoji ni signos de exclamación", () => {
    const html = renderToStaticMarkup(<SocialShareButtons shareText="Hola" variant="full" />);
    expect(html).not.toContain("💬");
    expect(html).toContain("Compartir en WhatsApp");
    expect(html).not.toContain("¡");
  });
});

describe("MatchShareCard", () => {
  const props = {
    leagueName: "Liga",
    homeTeamName: "A",
    awayTeamName: "B",
    homeScore: 0,
    awayScore: 0,
    matchStatus: "scheduled",
    matchDate: "hoy",
  };

  it("tema oscuro usa tokens pub y textos en sentido de oración", () => {
    const html = renderToStaticMarkup(<MatchShareCard {...props} theme="dark" />);
    expect(html).toContain("bg-pub-accent-strong");
    expect(html).toContain("Descargar imagen PNG");
    expect(html).toContain("Copiar enlace");
    expect(html).not.toMatch(/emerald|white\/5/);
  });

  it("tema claro (dashboard) conserva sus clases", () => {
    const html = renderToStaticMarkup(<MatchShareCard {...props} />);
    expect(html).toContain("text-emerald-700");
    expect(html).not.toContain("pub-");
  });
});
