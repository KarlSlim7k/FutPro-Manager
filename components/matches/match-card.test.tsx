import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CedulaSignaturesSection } from "./cedula-signatures-section";
import { MatchCard } from "./match-card";
import { formatMatchCardDate } from "./match-card-parts";
import { MatchListFilters } from "./match-list-filters";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

const base = {
  matchId: "m-1",
  leagueSlug: "liga",
  homeTeamName: "Halcones",
  awayTeamName: "Lobos",
  venueName: null,
  scheduledAt: "2026-10-05T04:26:00Z",
  homeScore: 2,
  awayScore: 0,
  roundName: "Jornada 1",
};

const card = (props: Partial<Parameters<typeof MatchCard>[0]> & { status: "completed" | "scheduled" | "cancelled" }) =>
  renderToStaticMarkup(<MatchCard {...base} {...props} />);

describe("MatchCard", () => {
  it("usa fecha corta en la zona de la liga", () => {
    expect(formatMatchCardDate(base.scheduledAt).replace(/\s/g, " ")).toBe(
      "dom 4 oct 2026, 10:26 p.m."
    );
  });

  it("pone el marcador entre los equipos y no señala faltantes en finalizados", () => {
    const html = card({ status: "completed" });
    expect(html).toContain("Halcones 2, Lobos 0");
    expect(html).toContain("2 – 0");
    expect(html).not.toContain("Marcador actual");
    expect(html).not.toContain("Sin sede asignada");
    expect(html).not.toContain("Sin árbitro");
  });

  it("en programados dice vs y lo que falta", () => {
    const html = card({ status: "scheduled" });
    expect(html).toContain("Halcones contra Lobos, sin resultado");
    expect(html).not.toContain("2 – 0");
    expect(html).toContain("Sin sede asignada · Sin árbitro");
  });

  it("conserva destinos y permisos", () => {
    const all = card({ status: "scheduled" });
    for (const path of ["", "/edit", "/result", "/events", "/cedula"]) {
      expect(all).toContain(`href="/dashboard/leagues/liga/matches/m-1${path}"`);
    }
    const readOnly = card({
      status: "scheduled",
      canEdit: false,
      canUpdateResult: false,
      canManageEvents: false,
    });
    expect(readOnly).not.toContain("/edit");
    expect(readOnly).not.toContain("/result");
    expect(readOnly).not.toContain("/events");
  });

  it("los cinco enlaces caben en un renglón en tarjetas angostas sin encoger el área táctil", () => {
    const html = card({ status: "scheduled" });
    expect(html).toContain("@container/acciones");
    expect(html).toContain("lg:gap-x-1");
    const links = html.match(/<a [^>]*class="[^"]*"/g) ?? [];
    expect(links).toHaveLength(5);
    for (const link of links) {
      for (const name of [
        "min-h-11",
        "min-w-11",
        "whitespace-nowrap",
        "@max-[18rem]/acciones:text-[13px]",
      ]) {
        expect(link).toContain(name);
      }
    }
  });

  it("cancelado: sin enlaces de resultado ni eventos, y lo dice", () => {
    const html = card({ status: "cancelled" });
    expect(html).toContain("Resultado y eventos no disponibles");
    expect(html).not.toContain("/result");
    expect(html).not.toContain("/events");
  });
});

describe("MatchListFilters", () => {
  it("va plegado sin filtros y abierto con alguno", () => {
    expect(renderToStaticMarkup(<MatchListFilters teams={[]} />)).not.toContain('open=""');
    expect(
      renderToStaticMarkup(<MatchListFilters teams={[]} currentStatus="completed" />)
    ).toContain('open=""');
  });
});

describe("CedulaSignaturesSection", () => {
  it("sin nombre deja el renglón en blanco y escribe el cargo una sola vez", () => {
    const html = renderToStaticMarkup(
      <CedulaSignaturesSection
        headRefName="Juan Pérez"
        firstAstName={null}
        secondAstName={null}
        fourthOffName={null}
        homeTeamName="Halcones"
        awayTeamName="Lobos"
        matchId="m-1"
      />
    );
    for (const role of ["Primer asistente", "Segundo asistente", "Cuarto oficial"]) {
      expect(html.split(role)).toHaveLength(2);
    }
    expect(html.match(/>\u00a0</g)).toHaveLength(3);
  });
});
