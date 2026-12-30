import { describe, it, expect } from "vitest";
import {
  formatMatchShareText,
  formatStandingsShareText,
  formatTopScorerShareText,
  formatTeamShareText,
  formatLeagueShareText,
  formatPlayerShareText,
  formatMatchesShareText,
  formatQuinielaShareText,
  buildWhatsAppShareUrl,
  buildTwitterShareUrl,
  buildFacebookShareUrl,
} from "./share-formatter";

describe("share-formatter", () => {
  it("formats match share text for finished match with score", () => {
    const text = formatMatchShareText({
      leagueName: "Liga Premier Dominical",
      roundName: "Jornada 5",
      homeTeam: "Águilas FC",
      awayTeam: "Tigres del Norte",
      homeScore: 3,
      awayScore: 2,
      status: "completed",
      date: "Domingo 20 Septiembre, 10:00 AM",
      url: "https://futpro.app/liga/premier/matches/123",
    });

    expect(text).toContain("¡Resultado Final!");
    expect(text).toContain("Águilas FC* 3 - 2 *Tigres del Norte");
    expect(text).toContain("Jornada 5 • Domingo 20 Septiembre, 10:00 AM");
    expect(text).toContain("https://futpro.app/liga/premier/matches/123");
  });

  it("formats match share text for scheduled upcoming match", () => {
    const text = formatMatchShareText({
      leagueName: "Liga Premier Dominical",
      roundName: "Jornada 6",
      homeTeam: "Leones",
      awayTeam: "Pumas",
      status: "scheduled",
      date: "Domingo 27 Septiembre",
    });

    expect(text).toContain("Próximo Partido");
    expect(text).toContain("Leones* vs *Pumas");
  });

  it("formats standings share text with positions and points", () => {
    const text = formatStandingsShareText({
      leagueName: "Torneo de Verano",
      seasonName: "Apertura 2026",
      topTeams: [
        { position: 1, name: "Atlético San Pancho", points: 15 },
        { position: 2, name: "Real Betis Amateur", points: 12 },
        { position: 3, name: "Deportivo Azteca", points: 10 },
      ],
      url: "https://futpro.app/liga/verano/standings",
    });

    expect(text).toContain("Tabla de Posiciones — Torneo de Verano");
    expect(text).toContain("🥇 *Atlético San Pancho* — 15 pts");
    expect(text).toContain("🥈 *Real Betis Amateur* — 12 pts");
    expect(text).toContain("🥉 *Deportivo Azteca* — 10 pts");
  });

  it("formats top scorers share text", () => {
    const text = formatTopScorerShareText({
      leagueName: "Liga Premier",
      leaders: [
        { position: 1, name: "Carlos Hernández", teamName: "Águilas", goals: 11 },
        { position: 2, name: "Mateo Silva", teamName: "Tigres", goals: 9 },
      ],
    });

    expect(text).toContain("Tabla de Goleo — Liga Premier");
    expect(text).toContain("🥇 *Carlos Hernández* (Águilas) — 11 goles");
  });

  it("generates correct WhatsApp and Twitter share URLs", () => {
    const waUrl = buildWhatsAppShareUrl("Hola Mundo");
    expect(waUrl).toBe("https://wa.me/?text=Hola%20Mundo");

    const twUrl = buildTwitterShareUrl("Golazo", "https://futpro.app");
    expect(twUrl).toContain("https://twitter.com/intent/tweet?");
    expect(twUrl).toContain("text=Golazo");
    expect(twUrl).toContain("url=https%3A%2F%2Ffutpro.app");
  });
});

describe("formatMatchShareText sin marcador", () => {
  const base = { leagueName: "Liga", homeTeam: "Leones", awayTeam: "Pumas" };

  it.each([
    ["completed", null, null],
    ["completed", undefined, undefined],
    ["completed", 2, null],
    ["in_progress", null, 0],
  ] as const)("%s con %s - %s no inventa resultado", (status, homeScore, awayScore) => {
    const text = formatMatchShareText({ ...base, status, homeScore, awayScore });
    expect(text).toContain("*Leones* No disponible *Pumas*");
    expect(text).not.toMatch(/null|undefined|\d - \d/);
  });

  it("conserva un 0 - 0 real", () => {
    const text = formatMatchShareText({ ...base, status: "completed", homeScore: 0, awayScore: 0 });
    expect(text).toContain("*Leones* 0 - 0 *Pumas*");
  });

  it("un partido programado dice vs aunque la base traiga 0 - 0", () => {
    const text = formatMatchShareText({ ...base, status: "scheduled", homeScore: 0, awayScore: 0 });
    expect(text).toContain("*Leones* vs *Pumas*");
  });
});

describe("formatTeamShareText", () => {
  it("nombra al equipo y la liga", () => {
    expect(formatTeamShareText({ teamName: "Halcones", leagueName: "Liga" })).toBe(
      "🛡️ *Halcones* en Liga"
    );
  });
});

describe("formatLeagueShareText", () => {
  it("incluye temporada, sede y enlace", () => {
    expect(
      formatLeagueShareText({
        leagueName: "Liga Perote",
        seasonName: "Apertura 2026",
        location: "Perote, Veracruz",
        url: "https://futpro.app/liga/perote",
      })
    ).toBe(
      "🏆 *Liga Perote*\nTemporada: Apertura 2026\n📍 Perote, Veracruz\n\n👉 Consulta el calendario, la tabla y los goleadores:\nhttps://futpro.app/liga/perote"
    );
  });

  it("omite lo que falta", () => {
    expect(formatLeagueShareText({ leagueName: "Liga Perote", location: null })).toBe(
      "🏆 *Liga Perote*"
    );
  });
});

describe("formatPlayerShareText", () => {
  const base = { playerName: "Ana Ruiz", leagueName: "Liga" };

  it("incluye equipo, posición, goles y enlace", () => {
    const text = formatPlayerShareText({
      ...base,
      teamName: "Halcones",
      position: "Delantera",
      goals: 7,
      url: "https://futpro.app/liga/x/players/1",
    });
    expect(text).toContain("*Ana Ruiz*");
    expect(text).toContain("Halcones • Liga");
    expect(text).toContain("Posición: Delantera");
    expect(text).toContain("7 goles");
    expect(text).toContain("https://futpro.app/liga/x/players/1");
  });

  it("usa el singular con un gol", () => {
    expect(formatPlayerShareText({ ...base, goals: 1 })).toMatch(/1 gol$/);
  });

  it.each([0, null, undefined])("con %s goles no anuncia cifra", (goals) => {
    expect(formatPlayerShareText({ ...base, goals })).toBe("👤 *Ana Ruiz*\n🛡️ Liga");
  });
});

describe("formatMatchesShareText y formatQuinielaShareText", () => {
  it("calendario con jornada y enlace", () => {
    const text = formatMatchesShareText({
      leagueName: "Liga",
      roundName: "Jornada 4",
      url: "https://futpro.app/liga/x/matches",
    });
    expect(text).toContain("Calendario — Liga");
    expect(text).toContain("Jornada 4");
    expect(text).toContain("https://futpro.app/liga/x/matches");
  });

  it("quiniela sin jornada ni enlace es solo el encabezado", () => {
    expect(formatQuinielaShareText({ leagueName: "Liga", roundName: null })).toBe(
      "🔮 *Quiniela de la afición — Liga*"
    );
  });
});

describe("buildFacebookShareUrl", () => {
  it("codifica el enlace completo", () => {
    expect(buildFacebookShareUrl("https://futpro.app/liga/x?a=1&b=2")).toBe(
      "https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Ffutpro.app%2Fliga%2Fx%3Fa%3D1%26b%3D2"
    );
  });
});
