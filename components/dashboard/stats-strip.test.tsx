import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StatsStrip } from "./stats-strip";

describe("StatsStrip", () => {
  it("un dato nulo se ve como — con aviso, nunca como 0", () => {
    const html = renderToStaticMarkup(
      <StatsStrip items={[{ label: "Equipos", value: null, context: "de 4 en total" }]} />
    );
    expect(html).toContain("—");
    expect(html).toContain("No se pudo cargar");
    expect(html).not.toContain(">0<");
    expect(html).not.toContain("de 4 en total");
  });

  it("un cero real se muestra como 0, con su contexto y su enlace", () => {
    const html = renderToStaticMarkup(
      <StatsStrip
        items={[
          { label: "Usuarios", value: 0, context: "de 4 en total", href: "/dashboard/users" },
        ]}
      />
    );
    expect(html).toContain(">0<");
    expect(html).toContain("de 4 en total");
    expect(html).toContain('href="/dashboard/users"');
    expect(html).not.toContain("No se pudo cargar");
  });
});
