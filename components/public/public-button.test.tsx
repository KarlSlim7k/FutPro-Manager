import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicButton, publicButtonClass } from "./public-button";

describe("PublicButton", () => {
  it("sin href renderiza un button type=button", () => {
    const html = renderToStaticMarkup(<PublicButton>Guardar</PublicButton>);
    expect(html).toMatch(/^<button[^>]*type="button"/);
    expect(html).toContain("Guardar");
  });

  it("permite type=submit", () => {
    expect(renderToStaticMarkup(<PublicButton type="submit">Enviar</PublicButton>)).toContain(
      'type="submit"'
    );
  });

  it("con href interno renderiza un enlace", () => {
    const html = renderToStaticMarkup(<PublicButton href="/explorar">Explorar</PublicButton>);
    expect(html).toMatch(/^<a[^>]*href="\/explorar"/);
  });

  it("con href externo y target=_blank agrega rel seguro", () => {
    const html = renderToStaticMarkup(
      <PublicButton href="https://example.com" target="_blank">
        Salir
      </PublicButton>
    );
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("mailto: y tel: usan <a> plano", () => {
    expect(renderToStaticMarkup(<PublicButton href="mailto:a@b.mx">Correo</PublicButton>)).toContain(
      'href="mailto:a@b.mx"'
    );
  });

  it("variantes planas con tokens pub y sin degradados ni transition-all", () => {
    const primary = publicButtonClass({ variant: "primary" });
    expect(primary).toContain("bg-pub-accent-strong");
    expect(primary).toContain("text-pub-on-accent");
    const secondary = publicButtonClass({ variant: "secondary" });
    expect(secondary).toContain("bg-pub-raised");
    expect(secondary).toContain("border-pub-line-strong");
    const ghost = publicButtonClass({ variant: "ghost" });
    expect(ghost).toContain("text-pub-soft");
    for (const cls of [primary, secondary, ghost]) {
      expect(cls).not.toMatch(/gradient|shadow|transition-all|scale|translate/);
      expect(cls).toContain("transition-colors");
      expect(cls).toContain("min-h-11");
      expect(cls).toContain("pub-focus");
    }
  });

  it("className del llamador se fusiona", () => {
    expect(publicButtonClass({ className: "w-full" })).toContain("w-full");
  });
});
