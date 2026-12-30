import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlayoffBracket } from "@/components/playoffs/playoff-bracket";
import { StatsAvatar } from "@/components/stats/stats-avatar";
import { TopScorersTable } from "@/components/stats/top-scorers-table";
import { Avatar } from "@/components/ui/avatar";
import type { PlayoffBracketData } from "@/lib/playoffs/playoff-utils";
import type { TopScorerItem } from "@/lib/stats/get-season-stats";

const EXTERNAL = "https://fotos.example.test/imagen.png";
const OWN = "https://proyecto.supabase.co/storage/v1/object/public/league-media/a.png";

const bracket = {
  roundOf16: [],
  quarterFinals: [],
  semiFinals: [],
  thirdPlace: null,
  final: {
    id: "f",
    stage: "final",
    format: "single",
    teamA: { id: "a", name: "Everton", slug: "everton", logo_url: EXTERNAL },
    teamB: { id: "b", name: "Molinos", slug: "molinos", logo_url: null },
    teamAScore: 0,
    teamBScore: 0,
    teamAPenalties: null,
    teamBPenalties: null,
    winnerId: null,
    matches: [{ id: "m", status: "scheduled", home_score: 0, away_score: 0 }],
  },
  hasPlayoffs: true,
} as unknown as PlayoffBracketData;

const scorers = [
  {
    playerId: "p",
    playerName: "Ana",
    playerPhoto: EXTERNAL,
    teamName: "Everton",
    teamSlug: "everton",
    goals: 2,
    penaltyGoals: 0,
    totalGoals: 2,
  },
] as TopScorerItem[];

/** La imagen debe ir directa: por `/_next/image` un host ajeno responde 400. */
function expectDirectImage(html: string, url = EXTERNAL) {
  expect(html).toContain(`src="${url}"`);
  expect(html).not.toContain("_next/image?url=https");
  const tag = html.match(new RegExp(`<img[^>]*src="${url.replaceAll(".", "\\.")}"[^>]*>`))![0];
  expect(tag).toMatch(/width="\d+"/);
  expect(tag).toMatch(/height="\d+"/);
  expect(tag).toContain('loading="lazy"');
}

describe("imágenes con URL externa o propia", () => {
  it.each([EXTERNAL, OWN])("Avatar usa el archivo original: %s", (url) => {
    expectDirectImage(renderToStaticMarkup(<Avatar src={url} fallback="Ana Ruiz" />), url);
  });

  it("Avatar sin foto muestra las iniciales", () => {
    const html = renderToStaticMarkup(<Avatar src={null} fallback="Ana Ruiz" />);

    expect(html).toContain("AR");
    expect(html).not.toContain("<img");
  });

  it("estadísticas", () => {
    expectDirectImage(renderToStaticMarkup(<StatsAvatar src={EXTERNAL} name="Ana" />));
  });

  it.each(["light", "dark"] as const)("tabla de goleadores (%s)", (theme) => {
    expectDirectImage(
      renderToStaticMarkup(<TopScorersTable scorers={scorers} leagueSlug="liga" theme={theme} />)
    );
  });

  it.each(["light", "dark"] as const)("bracket (%s)", (theme) => {
    expectDirectImage(
      renderToStaticMarkup(<PlayoffBracket bracket={bracket} leagueSlug="liga" theme={theme} />)
    );
  });
});
