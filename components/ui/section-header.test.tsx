import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SectionHeader } from "./section-header";

describe("SectionHeader", () => {
  it("el título por defecto crece a partir de sm", () => {
    const html = renderToStaticMarkup(<SectionHeader title="Ligas" />);
    expect(html).toContain("font-display");
    expect(html).toContain("text-2xl");
    expect(html).toContain("sm:text-3xl");
    expect(html).toContain("font-semibold");
  });

  it("un tamaño pedido en titleClassName manda en todos los anchos", () => {
    const html = renderToStaticMarkup(
      <SectionHeader title="Calendario" titleClassName="text-lg font-semibold" />
    );
    expect(html).toContain("text-lg");
    expect(html).not.toContain("text-2xl");
    expect(html).not.toContain("sm:text-3xl");
  });
});
