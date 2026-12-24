import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { formatMatchDateTime } from "@/lib/dates/format-match-date";
import { QuinielaBoard, type QuinielaMatchItem } from "./quiniela-board";

const originalTz = process.env.TZ;
const zones = ["UTC", "America/Mexico_City"] as const;

const match: QuinielaMatchItem = {
  id: "m1",
  roundName: "Jornada 1",
  scheduledAt: "2026-03-14T12:00:00-06:00",
  status: "scheduled",
  homeTeam: { id: "a", name: "Águilas" },
  awayTeam: { id: "b", name: "Lobos" },
};

function renderIn(tz: string) {
  process.env.TZ = tz;
  return renderToString(<QuinielaBoard leagueSlug="liga" leagueName="Liga" matches={[match]} />);
}

describe("QuinielaBoard dates", () => {
  afterEach(() => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  it("formats the kickoff in Mexico City time in every process time zone", () => {
    const outputs = zones.map((tz) => {
      process.env.TZ = tz;
      return formatMatchDateTime(match.scheduledAt);
    });
    expect(outputs[0]).toBe(outputs[1]);
    expect(outputs[0]).toMatch(/12:00/);
  });

  it("renders the same markup in UTC and America/Mexico_City", () => {
    const utc = renderIn("UTC");
    const mexico = renderIn("America/Mexico_City");
    expect(mexico).toBe(utc);
    expect(utc).toMatch(/12:00/);
    expect(utc).not.toMatch(/06:00/);
  });
});

describe("QuinielaBoard saved state", () => {
  it("does not say a prediction was saved when none has been made", () => {
    const html = renderIn("UTC");
    expect(html).not.toContain("Pronóstico guardado");
    expect(html).toMatch(/0<!-- --> \/ <!-- -->1/);
  });
});

describe("QuinielaBoard copy", () => {
  const html = renderToString(<QuinielaBoard leagueSlug="liga" leagueName="Liga" matches={[match]} />);

  it("keeps the no-betting notice and drops the decorative wording", () => {
    expect(html).toContain("No involucra apuestas en dinero ni azar mercantil conforme a la legislación de la SEGOB");
    expect(html).toContain("3 pts por acertar el marcador exacto, 1 pt por acertar el ganador/empate");
    expect(html).not.toContain("por la gloria");
    expect(html).not.toContain("Predicciones oficiales");
  });

  it("has no heading level 1 (the page already has the league h1)", () => {
    expect(html).not.toContain("<h1");
  });

  it("keeps Compartir out of the stats group", () => {
    const stats = html.slice(html.indexOf("<dl"), html.indexOf("</dl>"));
    expect(stats).not.toContain("Compartir");
    expect(html).toContain("Compartir");
  });
});
