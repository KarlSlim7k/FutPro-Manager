import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./empty-state";
import { Eyebrow } from "./eyebrow";
import { StatusBadge } from "./status-badge";
import { MatchStatusBadge } from "@/components/matches/match-status-badge";

describe("tone=inverse", () => {
  it("EmptyState inverse usa superficies pub; el default no cambia", () => {
    const inverse = renderToStaticMarkup(
      <EmptyState tone="inverse" title="Sin partidos" description="Aún no hay." />
    );
    expect(inverse).toContain("bg-pub-card");
    expect(inverse).toContain("font-display");
    expect(inverse).toContain("text-pub-soft");

    const def = renderToStaticMarkup(<EmptyState title="Sin partidos" description="Aún no hay." />);
    expect(def).toContain("bg-white");
    expect(def).toContain("border-gray-200");
    expect(def).not.toContain("pub-");
  });

  it("StatusBadge inverse usa superficie raised y texto por variante; el default no cambia", () => {
    const inverse = renderToStaticMarkup(
      <StatusBadge tone="inverse" variant="success">
        Finalizado
      </StatusBadge>
    );
    expect(inverse).toContain("bg-pub-raised");
    expect(inverse).toContain("text-pub-accent");

    const def = renderToStaticMarkup(<StatusBadge variant="success">Finalizado</StatusBadge>);
    expect(def).toContain("bg-emerald-100");
    expect(def).toContain("rounded-full");
    expect(def).not.toContain("pub-");
  });

  it("Eyebrow va en frase normal en los tres tonos; inverse en color soft, default en gris y brand en verde", () => {
    const inverse = renderToStaticMarkup(<Eyebrow tone="inverse">Temporada</Eyebrow>);
    expect(inverse).toContain("text-pub-soft");
    expect(inverse).toContain("normal-case");
    expect(inverse).toContain("tracking-normal");
    expect(inverse).not.toMatch(/(^|[\s"])uppercase/);
    expect(inverse).not.toContain("emerald");

    const def = renderToStaticMarkup(<Eyebrow>Temporada</Eyebrow>);
    expect(def).toContain("text-xs");
    expect(def).toContain("font-medium");
    expect(def).toContain("text-gray-600");
    expect(def).not.toContain("uppercase");
    expect(def).not.toContain("tracking-");
    expect(def).not.toContain("pub-");

    const brand = renderToStaticMarkup(<Eyebrow tone="brand">Temporada</Eyebrow>);
    expect(brand).toContain("text-emerald-700");
    expect(brand).toContain("font-medium");
    expect(brand).not.toContain("uppercase");
    expect(brand).not.toContain("tracking-");
  });

  it("MatchStatusBadge inverse pasa por StatusBadge inverse; el default no cambia", () => {
    const completed = renderToStaticMarkup(<MatchStatusBadge tone="inverse" status="completed" />);
    expect(completed).toContain("bg-pub-raised");
    expect(completed).toContain("Finalizado");

    const live = renderToStaticMarkup(<MatchStatusBadge tone="inverse" status="in_progress" />);
    expect(live).toContain("En vivo");
    expect(live).toContain("motion-safe:animate-ping");
    expect(live).not.toContain("EN VIVO");

    const scheduledDefault = renderToStaticMarkup(<MatchStatusBadge status="scheduled" />);
    expect(scheduledDefault).toContain("bg-gray-100");
    const liveDefault = renderToStaticMarkup(<MatchStatusBadge status="in_progress" />);
    expect(liveDefault).toContain("En vivo");
    expect(liveDefault).toContain("bg-red-100");
  });
});
