import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicMatchCard, PublicMatchList } from "./public-match-card";
import type { MatchStatus } from "@/types/database";

function render(status: MatchStatus, extra: Partial<Parameters<typeof PublicMatchCard>[0]> = {}) {
  return renderToStaticMarkup(
    <PublicMatchList>
      <PublicMatchCard
        homeTeamName="Pumas"
        awayTeamName="Cuervos"
        venueName="Campo municipal"
        scheduledAt="2026-09-20T18:00:00Z"
        status={status}
        homeScore={2}
        awayScore={1}
        roundName="Jornada 12"
        detailHref="/liga/x/matches/1"
        {...extra}
      />
    </PublicMatchList>
  );
}

describe("PublicMatchCard", () => {
  it("finalizado: muestra marcador y no lleva insignia", () => {
    const html = render("completed");
    expect(html).toContain("2 – 1");
    expect(html).not.toContain("Finalizado");
  });

  it("programado: muestra vs sin marcador y sin insignia", () => {
    const html = render("scheduled");
    expect(html).toContain(">vs<");
    expect(html).not.toContain("2 – 1");
    expect(html).not.toContain("Programado");
  });

  it.each([
    ["in_progress", "En vivo"],
    ["postponed", "Pospuesto"],
    ["cancelled", "Cancelado"],
  ] as const)("%s se destaca con insignia", (status, label) => {
    expect(render(status)).toContain(label);
  });

  it("en juego muestra el marcador; pospuesto no", () => {
    expect(render("in_progress")).toContain("2 – 1");
    expect(render("postponed")).not.toContain("2 – 1");
  });

  it("showRound=false no repite la jornada", () => {
    expect(render("completed")).toContain("Jornada 12");
    expect(render("completed", { showRound: false })).not.toContain("Jornada 12");
  });

  it("sin estilos viejos: sin transition-all, hover:-translate ni backdrop-blur", () => {
    const html = render("completed");
    expect(html).not.toMatch(/transition-all|hover:-translate|backdrop-blur|bg-slate|emerald/);
  });

  it("muestra avisos explícitos cuando faltan fecha/hora o marcador en un partido finalizado", () => {
    const html = render("completed", { scheduledAt: null, homeScore: null, awayScore: null });
    expect(html).toContain("Fecha y hora no disponibles");
    expect(html).toContain("No disponible");
    expect(html).not.toContain("0 – 0");
  });
});
