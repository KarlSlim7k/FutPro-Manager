import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { isResultOverdue } from "./is-result-overdue";
import { MatchScore } from "./match-score";

describe("MatchScore", () => {
  it.each(["completed", "in_progress"] as const)("muestra el marcador en %s", (status) => {
    const html = renderToStaticMarkup(<MatchScore status={status} homeScore={0} awayScore={1} />);
    expect(html).toContain("0 – 1");
    expect(html).toContain("font-display");
    expect(html).toContain("tabular-nums");
  });

  it.each(["scheduled", "postponed", "cancelled"] as const)(
    "no muestra el 0 – 0 por defecto en %s",
    (status) => {
      const html = renderToStaticMarkup(<MatchScore status={status} homeScore={0} awayScore={0} />);
      expect(html).toContain("Sin resultado");
      expect(html).not.toContain("0 – 0");
    }
  );
});

describe("isResultOverdue", () => {
  const kickoff = "2026-09-13T18:00:00Z";

  it("avisa solo cuando pasaron más de 3 horas", () => {
    expect(isResultOverdue("scheduled", kickoff, new Date("2026-09-13T21:00:00Z"))).toBe(false);
    expect(isResultOverdue("scheduled", kickoff, new Date("2026-09-13T21:00:01Z"))).toBe(true);
  });

  it("no avisa si el partido ya no está programado", () => {
    const later = new Date("2026-09-14T18:00:00Z");
    expect(isResultOverdue("completed", kickoff, later)).toBe(false);
    expect(isResultOverdue("postponed", kickoff, later)).toBe(false);
    expect(isResultOverdue("cancelled", kickoff, later)).toBe(false);
    expect(isResultOverdue("in_progress", kickoff, later)).toBe(false);
  });
});
