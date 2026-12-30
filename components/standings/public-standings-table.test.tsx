import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { formatGoalDifference, PublicStandingsTable } from "./public-standings-table";
import { StandingsTableView } from "./standings-table-view";
import type { StandingRowViewModel } from "./types";

function row(overrides: Partial<StandingRowViewModel> & { team_id: string; name: string }): StandingRowViewModel {
  const { name, ...rest } = overrides;
  return {
    id: `s-${rest.team_id}`,
    played: 10,
    won: 6,
    drawn: 2,
    lost: 2,
    goals_for: 20,
    goals_against: 10,
    goal_difference: 10,
    points: 20,
    team: { id: rest.team_id, name, slug: name.toLowerCase() },
    form: ["W", "D", "L"],
    ...rest,
  };
}

const rows = [
  row({ team_id: "a", name: "Everton", points: 82, goal_difference: 55 }),
  row({ team_id: "b", name: "Coyotes", points: 50, goal_difference: -33 }),
  row({ team_id: "c", name: "Vaper", played: 0, points: 0, goal_difference: 0, form: [] }),
];

describe("formatGoalDifference", () => {
  it("shows an explicit sign", () => {
    expect(formatGoalDifference(55)).toBe("+55");
    expect(formatGoalDifference(-33)).toBe("\u221233");
    expect(formatGoalDifference(0)).toBe("0");
  });
});

describe("PublicStandingsTable", () => {
  const html = renderToString(<PublicStandingsTable rows={rows} leagueSlug="liga" />);

  it("renders one compact <details> per team on mobile", () => {
    expect(html.match(/<details/g)).toHaveLength(rows.length);
    expect(html).toContain("Ver equipo");
  });

  it("renders a desktop table with the key columns", () => {
    expect(html).toContain("<table");
    for (const header of ["PJ", "DG", "Pts", "Racha"]) {
      expect(html).toContain(`>${header}<`);
    }
    expect(html).toContain("+55");
    expect(html).toContain("\u221233");
  });

  it("does not use the old per-team card, mono numbers or bold weights", () => {
    expect(html).not.toMatch(/font-(bold|black|extrabold)/);
    expect(html).not.toMatch(/font-mono/);
    expect(html).not.toMatch(/uppercase/);
  });

  it("reserves the accent for the leader only", () => {
    const accentCount = (html.match(/text-pub-accent/g) ?? []).length;
    // posición + puntos del líder, en tabla de escritorio y en móvil
    expect(accentCount).toBe(4);
  });

  it("shows unavailable markers and official-table footnote when breakdown fields are null", () => {
    const summaryRows = [
      row({
        team_id: "sj",
        name: "Sor Juana",
        played: 15,
        won: null,
        drawn: null,
        lost: null,
        goals_for: null,
        goals_against: null,
        goal_difference: 32,
        points: 38,
      }),
    ];
    const summaryHtml = renderToString(<PublicStandingsTable rows={summaryRows} leagueSlug="pfe" />);
    expect(summaryHtml).toContain("—");
    expect(summaryHtml).toContain("no están disponibles en la tabla oficial");
  });
});

describe("StandingsTableView theme", () => {
  it("dashboard: light compact list on mobile and gray table on desktop, without losing data", () => {
    const html = renderToString(
      <StandingsTableView rows={rows} leagueSlug="liga" basePath="/dashboard/leagues" />
    );
    expect(html).toContain("divide-gray-200");
    expect(html).not.toContain("pub-");
    expect(html).not.toMatch(/font-(bold|black|extrabold)|font-mono|uppercase/);
    // Una fila desplegable por equipo, con los puntos una sola vez en móvil
    expect(html.match(/<details/g)).toHaveLength(rows.length);
    expect(html.match(/>82</g)).toHaveLength(2); // lista móvil + tabla de escritorio
    for (const stat of ["Ganados", "Empatados", "Perdidos", "Goles a favor", "Goles en contra"]) {
      expect(html).toContain(`<abbr title="${stat}"`);
    }
    expect(html).toContain("Racha");
    // Enlace al equipo en la lista móvil y en la tabla
    expect(html.match(/href="\/dashboard\/leagues\/liga\/teams\/everton"/g)).toHaveLength(2);
  });

  it("uses the public table for /liga", () => {
    const html = renderToString(<StandingsTableView rows={rows} leagueSlug="liga" basePath="/liga" theme="dark" />);
    expect(html).toContain("<details");
  });
});
