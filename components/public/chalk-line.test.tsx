import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChalkLine } from "./chalk-line";

describe("ChalkLine", () => {
  it("es decorativa: oculta a lectores de pantalla y sin foco", () => {
    const html = renderToStaticMarkup(<ChalkLine />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('focusable="false"');
  });

  it("usa el color de cal con opacidad moderada y sin degradados ni filtros", () => {
    const html = renderToStaticMarkup(<ChalkLine />);
    expect(html).toContain("text-pub-cal");
    expect(html).toContain('fill="currentColor"');
    expect(html).not.toMatch(/gradient|filter|blur/i);
  });

  it("acepta clases extra para el margen", () => {
    expect(renderToStaticMarkup(<ChalkLine className="my-12" />)).toContain("my-12");
  });
});
