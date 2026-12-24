import { describe, expect, it } from "vitest";
import { shortRoundLabels } from "./round-labels";

describe("shortRoundLabels", () => {
  it("acorta jornadas y fases", () => {
    expect(
      shortRoundLabels([
        "Jornada 5",
        "Octavos de final",
        "Cuartos de final",
        "Semifinales",
        "Tercer lugar",
        "Final",
        "General",
      ])
    ).toEqual(["J5", "Octavos", "Cuartos", "Semis", "3er lugar", "Final", "General"]);
  });

  it("distingue los nombres que comparten inicio", () => {
    expect(
      shortRoundLabels([
        "Jornada 29",
        "Jornada 29 - Administrativo",
        "Jornada 38",
        "Jornada 38 - Default",
        "Cuartos de final (ida)",
        "Cuartos de final (vuelta)",
        "Semifinal Ida",
        "Semifinal Vuelta",
      ])
    ).toEqual([
      "J29",
      "J29 adm.",
      "J38",
      "J38 def.",
      "Cuartos ida",
      "Cuartos vta.",
      "Semis ida",
      "Semis vta.",
    ]);
  });

  it("nunca repite una etiqueta en la misma gráfica", () => {
    const labels = shortRoundLabels([
      "Semifinal",
      "Semifinales",
      "semifinal",
      "Jornada 1",
      "Jornada  1",
      "Repechaje de ascenso A",
      "Repechaje de ascenso B",
    ]);
    expect(new Set(labels.map((label) => label.toLowerCase())).size).toBe(labels.length);
    expect(labels.slice(0, 3)).toEqual(["Semis", "Semis 2", "Semis 3"]);
  });
});
