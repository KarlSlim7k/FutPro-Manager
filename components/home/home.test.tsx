import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AnimatedCounter } from "./animated-counter";
import { FaqAccordion } from "./faq-accordion";
import { HeroStandings } from "./hero-standings";
import { ProductPreview } from "./product-preview";
import { Reveal } from "./reveal";
import type { HomeData } from "@/lib/home/get-home-data";

const emptyData: HomeData = {
  unavailable: false,
  stats: { leagues: 0, teams: 0, finishedMatches: 0, leagueNames: [] },
  standings: [],
  upcoming: [],
  results: [],
  demoSlug: null,
};

describe("portada: componentes sin JavaScript", () => {
  it("AnimatedCounter trae la cifra final en el HTML", () => {
    const html = renderToStaticMarkup(<AnimatedCounter value={1240} />);
    expect(html).toContain("tabular-nums");
    expect(html).toMatch(/1[,\s\u00a0]?240/);
    expect(html).not.toContain(">0<");
  });

  it("Reveal nace visible y sin transition-all", () => {
    const html = renderToStaticMarkup(
      <Reveal>
        <p>hola</p>
      </Reveal>
    );
    expect(html).toContain("opacity-100");
    expect(html).not.toContain("opacity-0");
    expect(html).not.toContain("transition-all");
  });

  it("FaqAccordion usa details: la primera abierta y una sola a la vez", () => {
    const html = renderToStaticMarkup(
      <FaqAccordion
        faqs={[
          { q: "Uno", a: "Respuesta uno" },
          { q: "Dos", a: "Respuesta dos" },
        ]}
      />
    );
    expect(html.match(/<details/g)).toHaveLength(2);
    expect(html.match(/ open=""/g)).toHaveLength(1);
    expect(html).toContain('name="faq-home"');
    expect(html).toContain("Respuesta dos");
    expect(html).not.toContain("transition-all");
  });
});

describe("portada: tabla del hero", () => {
  const rows = [
    { pos: 1, name: "Águilas FC", played: 8, points: 22, diff: "+14" },
    { pos: 2, name: "Real Perote", played: 8, points: 18, diff: "+9" },
  ];

  it("muestra posición, equipo, PJ, DG y Pts, con el líder resaltado", () => {
    const html = renderToStaticMarkup(
      <HeroStandings rows={rows} isSample={false} demoHref="/liga/demo" />
    );
    for (const text of ["Águilas FC", "Real Perote", "PJ", "DG", "Pts", "+14"]) {
      expect(html).toContain(text);
    }
    expect(html).toContain("text-pub-accent");
    expect(html).toContain("tabular-nums");
    expect(html).toContain('href="/liga/demo"');
    expect(html).not.toMatch(/font-(bold|extrabold|black)|font-mono/);
  });

  it("marca los datos de ejemplo y no enlaza a la liga completa", () => {
    const html = renderToStaticMarkup(
      <HeroStandings rows={rows} isSample demoHref="/explorar" />
    );
    expect(html).toContain("Datos de ejemplo");
    expect(html).not.toContain("Ver tabla y calendario completo");
  });

  it("muestra el último resultado debajo de la tabla", () => {
    const html = renderToStaticMarkup(
      <HeroStandings
        rows={rows}
        isSample={false}
        demoHref="/x"
        lastResult={{
          id: "1",
          home: "Perris FC",
          away: "Pumas",
          homeScore: 0,
          awayScore: 1,
          status: "completed",
          scheduledAt: null,
          round: null,
        }}
      />
    );
    expect(html).toContain("Último resultado");
    expect(html).toContain("Perris FC");
    expect(html).toContain("Pumas");
  });
});

describe("portada: vista previa del producto", () => {
  it("con datos vacíos marca los ejemplos y no repite la tabla", () => {
    const html = renderToStaticMarkup(
      <ProductPreview data={emptyData} demoHref="/explorar" />
    );
    expect(html).toContain("Datos de ejemplo");
    expect(html).toContain("Cédula y detalle de partido");
    expect(html).toContain("Panel administrativo");
    expect(html).toContain("Incidencias del partido");
    expect(html).not.toContain("<table");
  });

  it("los botones simulados no son botones ni enlaces", () => {
    const html = renderToStaticMarkup(
      <ProductPreview data={emptyData} demoHref="/explorar" />
    );
    expect(html).toContain("+ Partido");
    expect(html).toContain("Gestionar equipos");
    expect(html).not.toMatch(/<button[^>]*>[^<]*(Partido|Gestionar)/);
    expect(html).not.toMatch(/<a [^>]*>[^<]*(\+ Partido|Gestionar equipos)/);
  });
});
