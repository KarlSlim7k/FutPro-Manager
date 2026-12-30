import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

import { SeasonStatsTabs } from "./season-stats-tabs";
import { SeasonOverviewCards } from "./season-overview-cards";

describe("SeasonStatsTabs", () => {
  it("public tabs carry no decorative icons and use sentence case", () => {
    const html = renderToString(<SeasonStatsTabs currentTab="standings" basePath="/liga/x/standings" />);
    expect(html).not.toContain("<svg");
    expect(html).toContain("Clasificación general");
    expect(html).toContain('aria-current="page"');
  });

  it("dashboard tabs keep their icons", () => {
    const html = renderToString(
      <SeasonStatsTabs currentTab="standings" basePath="/dashboard/leagues/x/standings" />
    );
    expect(html).toContain("<svg");
    expect(html).toContain("Clasificación general");
  });
});

describe("SeasonOverviewCards", () => {
  it("shows plain numbers; yellow and red only as small card marks", () => {
    const html = renderToString(
      <SeasonOverviewCards
        overview={{
          totalGoals: 74,
          goalsPerMatch: 3.89,
          completedMatches: 19,
          totalMatches: 24,
          totalYellowCards: 3,
          totalRedCards: 1,
          cardsPerMatch: 0.2,
        } as never}
      />
    );
    expect(html).toContain("74");
    expect(html).not.toMatch(/text-(amber|rose|yellow|red)-/);
    expect(html.match(/bg-yellow-400/g)).toHaveLength(1);
    expect(html.match(/bg-red-500/g)).toHaveLength(1);
    expect(html).not.toContain("<svg");
  });

  it("marks cards as unavailable when no card events were recorded", () => {
    const html = renderToString(
      <SeasonOverviewCards
        overview={{
          totalGoals: 54,
          goalsPerMatch: 3.38,
          completedMatches: 16,
          totalMatches: 18,
          totalYellowCards: 0,
          totalRedCards: 0,
          cardsPerMatch: 0,
        }}
      />
    );
    expect(html).toContain("54");
    expect(html).toContain("No disponible");
    expect(html).toContain("—");
  });
});
