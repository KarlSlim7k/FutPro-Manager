import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlayerCredentialCard } from "./player-credential-card";

const base = {
  leagueName: "Primera A",
  seasonName: "Temporada 2026",
  playerName: "Juan Pérez",
  teamName: "Halcones",
  qrSvg: "<svg></svg>",
  folioNumber: "FUT-ABCD1234",
  dominantFoot: "left",
} as const;

describe("PlayerCredentialCard", () => {
  it("shows Spanish labels and no emoji or uppercase tracking", () => {
    const html = renderToString(<PlayerCredentialCard {...base} status="active" />);
    expect(html).toContain("Habilitado");
    expect(html).toContain("Izquierda");
    expect(html).not.toMatch(/[\u26D4\u2713\u2705]/u);
    expect(html).not.toMatch(/uppercase|tracking-wider|bg-gradient|font-black/);
  });

  it("shows suspended with an icon, not an emoji", () => {
    const html = renderToString(<PlayerCredentialCard {...base} status="suspended" />);
    expect(html).toContain("Suspendido");
    expect(html).toContain("<svg");
  });

  it("pinta el dorsal 0 y no inventa número cuando falta", () => {
    const withZero = renderToString(<PlayerCredentialCard {...base} status="active" jerseyNumber={0} />);
    expect(withZero).toContain('aria-label="Número 0"');
    const without = renderToString(<PlayerCredentialCard {...base} status="active" jerseyNumber={null} />);
    expect(without).not.toContain('aria-label="Número');
  });

  it("translates other statuses instead of printing the raw enum", () => {
    const html = renderToString(<PlayerCredentialCard {...base} status="released" />);
    expect(html).toContain("Liberado");
    expect(html).not.toContain(">released<");
  });
});
