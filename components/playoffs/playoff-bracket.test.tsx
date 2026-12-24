import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlayoffBracket } from "./playoff-bracket";
import type { PlayoffBracketData, PlayoffSeries } from "@/lib/playoffs/playoff-utils";

function series(id: string, a: string, b: string): PlayoffSeries {
  return {
    id,
    stage: "quarter_finals",
    format: "single",
    teamA: { id: `${id}-a`, name: a, slug: a.toLowerCase(), logo_url: null },
    teamB: { id: `${id}-b`, name: b, slug: b.toLowerCase(), logo_url: null },
    teamAScore: 0,
    teamBScore: 0,
    teamAPenalties: null,
    teamBPenalties: null,
    winnerId: null,
    matches: [
      {
        id: `${id}-m`,
        status: "scheduled",
        home_score: 0,
        away_score: 0,
      },
    ],
  } as unknown as PlayoffSeries;
}

const onlyQuarters: PlayoffBracketData = {
  roundOf16: [],
  quarterFinals: [series("q1", "Everton", "Molinos"), series("q2", "PSG", "Pumas")],
  semiFinals: [],
  thirdPlace: null,
  final: null,
  hasPlayoffs: true,
};

describe("PlayoffBracket", () => {
  it("public: a single round uses the full width instead of one narrow column", () => {
    const html = renderToString(<PlayoffBracket bracket={onlyQuarters} leagueSlug="liga" theme="dark" />);
    expect(html).toContain("lg:grid-cols-4");
    expect(html).not.toContain("min-w-[720px]");
    expect(html).not.toMatch(/uppercase|backdrop-blur|ring-amber/);
    // No marcador real mientras el partido está programado
    expect(html).toContain("Programado");
    expect(html).not.toContain("0 - 0");
  });

  it("dashboard: keeps the light three-column bracket", () => {
    const html = renderToString(
      <PlayoffBracket bracket={onlyQuarters} leagueSlug="liga" basePath="/dashboard/leagues" />
    );
    expect(html).toContain("min-w-[720px]");
    expect(html).not.toContain("pub-");
  });
});
