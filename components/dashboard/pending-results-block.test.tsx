import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PendingResultsBlock, type PendingResultMatch } from "./pending-results-block";

function match(id: number): PendingResultMatch {
  return {
    id: `m${id}`,
    homeTeamName: `Local ${id}`,
    awayTeamName: `Visita ${id}`,
    leagueName: "Primera",
    leagueSlug: "primera",
    roundName: "Jornada 5",
    scheduledAt: "2026-09-13T18:00:00Z",
  };
}

describe("PendingResultsBlock", () => {
  const render = (loaded: number, total: number) =>
    renderToStaticMarkup(
      <PendingResultsBlock
        matches={Array.from({ length: loaded }, (_, i) => match(i + 1))}
        total={total}
      />
    ).replaceAll("<!-- -->", "");

  it("con varios: 5 a la vista y el resto en el mismo bloque, con sus enlaces", () => {
    const html = render(6, 6);
    expect(html).toContain("6 partidos sin resultado");
    expect(html).toContain("Ya pasó su fecha y siguen como programados");
    expect(html).toContain('href="/dashboard/leagues/primera/matches/m1/result"');
    expect(html).toContain('aria-label="Capturar resultado: Local 1 vs Visita 1"');
    expect(html).toContain("Primera · Jornada 5</span>");
    // La fecha no se parte y el texto corto de móvil convive con el completo.
    expect(html).toMatch(/whitespace-nowrap[^"]*">13 sep 2026/);
    expect(html).toContain(">Capturar</span>");
    expect(html).toContain(">Capturar resultado</span>");

    const [visible, hidden] = html.split("<details");
    expect(visible.match(/<li/g)).toHaveLength(5);
    expect(hidden).toContain("Ver 1 partido más");
    expect(hidden).toContain('href="/dashboard/leagues/primera/matches/m6/result"');
    expect(html).not.toContain('href="/dashboard/matches"');
    expect(html).not.toContain("Se muestran");
  });

  it("si hay más de los cargados, lo dice", () => {
    const html = render(50, 80);
    expect(html).toContain("80 partidos sin resultado");
    expect(html).toContain("Ver 45 partidos más");
    expect(html).toContain("Se muestran 50 de 80");
  });

  it("con uno: singular y sin enlace al resto", () => {
    const html = renderToStaticMarkup(<PendingResultsBlock matches={[match(1)]} total={1} />);
    expect(html).toContain("1 partido sin resultado");
    expect(html).toContain("Ya pasó su fecha y sigue como programado");
    expect(html).not.toContain("<details");
  });

  it("con cero no se muestra", () => {
    expect(renderToStaticMarkup(<PendingResultsBlock matches={[]} total={0} />)).toBe("");
  });

  it("si la consulta falla avisa en vez de ocultarse", () => {
    const html = renderToStaticMarkup(<PendingResultsBlock matches={[]} total={0} failed />);
    expect(html).toContain("No se pudieron cargar los partidos sin resultado");
    expect(html).not.toContain("Capturar resultado");
  });
});
