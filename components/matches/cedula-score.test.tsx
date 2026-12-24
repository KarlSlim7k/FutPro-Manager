import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CedulaScore } from "./cedula-score";

describe("CedulaScore", () => {
  it.each(["scheduled", "postponed", "cancelled"] as const)(
    "deja el marcador en blanco para escribirlo en %s",
    (status) => {
      const html = renderToStaticMarkup(<CedulaScore status={status} homeScore={0} awayScore={0} />);
      expect(html).toContain("Sin resultado");
      expect(html.match(/border-b-2/g)).toHaveLength(2);
      expect(html).toContain("–");
      expect(html).not.toContain(">0");
    }
  );

  it.each(["completed", "in_progress"] as const)("imprime el marcador y los penales en %s", (status) => {
    const html = renderToStaticMarkup(
      <CedulaScore
        status={status}
        homeScore={1}
        awayScore={1}
        homePenaltyScore={4}
        awayPenaltyScore={3}
      />
    );
    expect(html).toContain("1 – 1");
    expect(html).toContain("(4 – 3 penales)");
    expect(html).not.toContain("Sin resultado");
  });
});
