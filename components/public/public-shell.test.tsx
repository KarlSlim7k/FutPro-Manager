import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicShell } from "./public-shell";

describe("PublicShell", () => {
  it("sin encabezado por defecto, con pie y fondo plano pub-bg", () => {
    const html = renderToStaticMarkup(
      <PublicShell>
        <main>contenido</main>
      </PublicShell>
    );
    expect(html).toContain("bg-pub-bg");
    expect(html).toContain("data-pub-shell");
    expect(html).toContain("contenido");
    expect(html).toContain("<footer");
    expect(html).not.toContain("<header");
  });

  it("no usa overflow-hidden en la raíz ni adornos de fondo", () => {
    const html = renderToStaticMarkup(<PublicShell>x</PublicShell>);
    const root = html.slice(0, html.indexOf(">") + 1);
    expect(root).not.toContain("overflow-hidden");
    expect(html).not.toMatch(/blur-\[|animate-float|animate-pulse|pattern/);
  });

  it("header=back muestra el enlace Volver al inicio", () => {
    const html = renderToStaticMarkup(<PublicShell header="back">x</PublicShell>);
    expect(html).toContain("<header");
    expect(html).toContain("Volver al inicio");
    expect(html).toContain('href="/"');
  });

  it("header=back acepta destino y texto propios", () => {
    const html = renderToStaticMarkup(
      <PublicShell header="back" backHref="/explorar" backLabel="Volver a ligas">
        x
      </PublicShell>
    );
    expect(html).toContain('href="/explorar"');
    expect(html).toContain("Volver a ligas");
  });

  it("header=brand muestra enlaces y la acción", () => {
    const html = renderToStaticMarkup(
      <PublicShell
        header="brand"
        navLinks={[{ label: "Ligas", href: "/explorar" }]}
        headerAction={<a href="/login">Entrar</a>}
      >
        x
      </PublicShell>
    );
    expect(html).toContain("Ligas");
    expect(html).toContain("Entrar");
    expect(html).not.toContain("Volver al inicio");
  });

  it("header=brand: en móvil cabe en una fila con un menú accesible", () => {
    const html = renderToStaticMarkup(
      <PublicShell
        header="brand"
        navLinks={[
          { label: "Explorar ligas", href: "/explorar" },
          { label: "Planes", href: "#planes" },
        ]}
        headerAction={<a href="/login">Entrar</a>}
      >
        x
      </PublicShell>
    );
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
    // La fila de la marca no se parte en dos (sin flex-wrap ni fila extra de enlaces).
    expect(header).not.toContain("flex-wrap");
    expect(header).not.toContain("overflow-x-auto");
    // Botón del menú: cerrado por defecto, con aria-controls apuntando al panel.
    const button = header.match(/<button[^>]*>/)?.[0] ?? "";
    expect(button).toContain('aria-expanded="false"');
    expect(button).toContain('aria-label="Abrir menú"');
    const controls = button.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controls).toBeTruthy();
    expect(header).toContain(`id="${controls}"`);
    expect(header).toMatch(/id="[^"]+"[^>]*hidden/);
    // El menú solo existe por debajo de lg; en escritorio van los enlaces en línea.
    expect(header).toContain("lg:hidden");
    expect(header).toContain("lg:flex");
  });

  it("header=back no cambia: sin menú y con el enlace de regreso", () => {
    const html = renderToStaticMarkup(<PublicShell header="back">x</PublicShell>);
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
    expect(header).not.toContain("aria-expanded");
    expect(header).not.toContain("flex-wrap");
    expect(header).toContain("whitespace-nowrap");
  });

  it("footer={false} omite el pie", () => {
    expect(renderToStaticMarkup(<PublicShell footer={false}>x</PublicShell>)).not.toContain("<footer");
  });

  it("el pie no trae el punto parpadeante ni los textos retirados", () => {
    const html = renderToStaticMarkup(<PublicShell>x</PublicShell>);
    expect(html).not.toContain("animate-pulse");
    expect(html).not.toContain("Plataforma activa");
    expect(html).not.toContain("Desarrollado con pasión");
    expect(html).toContain("FutPro Manager");
  });

  it("la marca del pie es la misma que la del encabezado", () => {
    const html = renderToStaticMarkup(<PublicShell header="back">x</PublicShell>);
    const lockups = html.match(/<a[^>]*aria-label="FutPro Manager, ir al inicio"/g) ?? [];
    expect(lockups).toHaveLength(2);
  });
});
