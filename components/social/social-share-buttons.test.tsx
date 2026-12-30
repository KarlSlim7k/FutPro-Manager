// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SocialShareButtons } from "./social-share-buttons";
import { MatchShareCard } from "./match-share-card";
import { slugifyFilename } from "./share-image";
import { PublicShareButton } from "@/components/public/public-share-button";

const matchProps = {
  leagueName: "Liga",
  homeTeamName: "Halcones",
  awayTeamName: "Lobos",
  homeScore: 0,
  awayScore: 0,
  matchStatus: "scheduled",
  matchDate: "hoy",
};

describe("SocialShareButtons", () => {
  it("compact: ícono lucide en vez de emoji y texto 'Copiar'", () => {
    const html = renderToStaticMarkup(<SocialShareButtons shareText="Hola" variant="compact" />);
    expect(html).not.toContain("💬");
    expect(html).toContain("<svg");
    expect(html).toContain("WhatsApp");
    expect(html).toContain("Copiar");
    expect(html).not.toContain("¡");
    expect(html).not.toContain("Imagen 1:1");
  });

  it("full: sin emoji ni signos de exclamación", () => {
    const html = renderToStaticMarkup(<SocialShareButtons shareText="Hola" variant="full" />);
    expect(html).not.toContain("💬");
    expect(html).toContain("Compartir en WhatsApp");
    expect(html).not.toContain("¡");
    expect(html).not.toContain("Descargar tarjeta");
  });
});

describe("MatchShareCard", () => {
  it("tema oscuro usa tokens pub y textos en sentido de oración", () => {
    const html = renderToStaticMarkup(<MatchShareCard {...matchProps} theme="dark" />);
    expect(html).toContain("bg-pub-accent-strong");
    expect(html).toContain("Descargar imagen 1:1");
    expect(html).toContain("Copiar enlace");
    expect(html).not.toMatch(/emerald|white\/5/);
  });

  it("tema claro (dashboard) conserva sus clases", () => {
    const html = renderToStaticMarkup(<MatchShareCard {...matchProps} />);
    expect(html).toContain("text-emerald-700");
    expect(html).not.toContain("pub-");
  });

  it("el HTML del servidor no depende de navigator.share", () => {
    expect(renderToStaticMarkup(<MatchShareCard {...matchProps} />)).not.toContain(
      "Compartir tarjeta"
    );
  });
});

describe("PublicShareButton", () => {
  it("solo con título sigue siendo un botón 'Compartir'", () => {
    const html = renderToStaticMarkup(<PublicShareButton title="Liga" />);
    expect(html.startsWith("<button")).toBe(true);
    expect(html).toContain("Compartir");
    expect(html).not.toContain("Descargar");
  });
});

describe("slugifyFilename", () => {
  it("quita acentos y signos", () => {
    expect(slugifyFilename("Partido Águilas F.C. vs Peñón")).toBe("partido-aguilas-f-c-vs-penon");
    expect(slugifyFilename("⚽")).toBe("tarjeta-futpro");
  });
});

describe("acciones en el navegador", () => {
  let container: HTMLDivElement;
  let root: Root;
  let saved: string[];
  const fetchMock = vi.fn();
  const writeText = vi.fn();

  const image = (type = "image/png", status = 200) => ({
    ok: status < 400,
    status,
    blob: async () => new Blob(["x"], { type }),
  });

  const define = (name: string, value: unknown) =>
    Object.defineProperty(navigator, name, { configurable: true, value });

  const render = async (node: React.ReactNode) => {
    await act(async () => root.render(node));
  };

  const click = async (label: string) => {
    const button = [...container.querySelectorAll("button")].find((b) =>
      b.textContent?.includes(label)
    );
    expect(button, `botón "${label}"`).toBeDefined();
    await act(async () => button!.click());
  };

  const statusText = () => container.querySelector('[role="status"]')?.textContent;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset().mockResolvedValue(image());
    writeText.mockReset().mockResolvedValue(undefined);
    define("clipboard", { writeText });
    URL.createObjectURL = vi.fn(() => "blob:tarjeta");
    URL.revokeObjectURL = vi.fn();
    saved = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      saved.push(this.download);
    });
    window.history.replaceState(null, "", "/liga/perote/matches/m-1/");
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    for (const name of ["share", "canShare", "clipboard"]) {
      delete (navigator as unknown as Record<string, unknown>)[name];
    }
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe("descarga desde MatchShareCard", () => {
    it("usa la opengraph-image del partido público y un nombre limpio", async () => {
      window.history.replaceState(null, "", "/dashboard/leagues/perote/matches/m-1");
      await render(<MatchShareCard {...matchProps} matchUrl="/liga/perote/matches/m-1" />);
      await click("Descargar imagen 1:1");
      expect(fetchMock.mock.calls[0][0]).toBe("/liga/perote/matches/m-1/opengraph-image");
      expect(saved).toEqual(["partido-halcones-vs-lobos.png"]);
      expect(statusText()).toBe("");
    });

    it("sin matchUrl parte de la ruta actual", async () => {
      await render(<MatchShareCard {...matchProps} theme="dark" />);
      await click("Descargar imagen 1:1");
      expect(fetchMock.mock.calls[0][0]).toBe("/liga/perote/matches/m-1/opengraph-image");
    });

    it("respeta imageUrl y downloadFilename, con la extensión real", async () => {
      fetchMock.mockResolvedValue(image("image/jpeg"));
      await render(
        <MatchShareCard {...matchProps} imageUrl="/card" downloadFilename="final.png" />
      );
      await click("Descargar imagen 1:1");
      expect(fetchMock.mock.calls[0][0]).toBe("/card");
      expect(saved).toEqual(["final.jpg"]);
    });

    it.each([
      ["un 404", () => Promise.resolve(image("image/png", 404))],
      ["una página HTML", () => Promise.resolve(image("text/html"))],
      ["un fallo de red", () => Promise.reject(new TypeError("offline"))],
    ])("con %s avisa y no guarda nada", async (_, response) => {
      fetchMock.mockImplementation(response);
      await render(<MatchShareCard {...matchProps} />);
      await click("Descargar imagen 1:1");
      expect(saved).toEqual([]);
      expect(statusText()).toBe("No se pudo descargar la imagen. Intenta de nuevo.");
    });
  });

  describe("compartir desde MatchShareCard", () => {
    const url = () => `${window.location.origin}/liga/perote/matches/m-1`;
    const card = <MatchShareCard {...matchProps} matchUrl="/liga/perote/matches/m-1" />;

    it("WhatsApp y copiar mandan el enlace completo", async () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      await render(card);
      await click("Enviar por WhatsApp");
      expect(decodeURIComponent(String(open.mock.calls[0][0]))).toContain(url());
      await click("Copiar enlace");
      expect(writeText).toHaveBeenCalledWith(url());
    });

    it("adjunta el PNG cuando el sistema lo permite", async () => {
      const share = vi.fn().mockResolvedValue(undefined);
      define("share", share);
      define("canShare", () => true);
      await render(card);
      await click("Compartir tarjeta");
      const data = share.mock.calls[0][0] as ShareData;
      expect(data.files?.[0].name).toBe("partido-halcones-vs-lobos.png");
      expect(data.text).toContain(url());
      expect(saved).toEqual([]);
    });

    it("si no admite archivos comparte el enlace sin descargar la imagen", async () => {
      const share = vi.fn().mockResolvedValue(undefined);
      define("share", share);
      await render(card);
      await click("Compartir tarjeta");
      expect(share.mock.calls[0][0]).toMatchObject({ url: url() });
      expect(share.mock.calls[0][0]).not.toHaveProperty("files");
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("si la imagen falla comparte el enlace", async () => {
      const share = vi.fn().mockResolvedValue(undefined);
      define("share", share);
      define("canShare", () => true);
      fetchMock.mockResolvedValue(image("image/png", 500));
      await render(card);
      await click("Compartir tarjeta");
      expect(share.mock.calls[0][0]).toMatchObject({ url: url() });
      expect(share.mock.calls[0][0]).not.toHaveProperty("files");
    });

    it("si el toque caducó pide otro y no vuelve a descargar", async () => {
      const share = vi
        .fn()
        .mockRejectedValueOnce(new DOMException("tarde", "NotAllowedError"))
        .mockResolvedValue(undefined);
      define("share", share);
      define("canShare", () => true);
      await render(card);
      await click("Compartir tarjeta");
      expect(statusText()).toBe("Tarjeta lista. Toca compartir otra vez.");
      await click("Compartir tarjeta");
      expect(share).toHaveBeenCalledTimes(2);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(statusText()).toBe("");
    });

    it("cerrar el menú no copia nada", async () => {
      define("share", vi.fn().mockRejectedValue(new DOMException("no", "AbortError")));
      await render(card);
      await click("Compartir tarjeta");
      expect(writeText).not.toHaveBeenCalled();
    });
  });

  describe("SocialShareButtons con imageUrl", () => {
    it.each([
      ["compact", "Imagen 1:1"],
      ["full", "Descargar tarjeta"],
    ] as const)("%s descarga la tarjeta", async (variant, label) => {
      await render(
        <SocialShareButtons
          shareText="Hola"
          title="Águilas FC"
          variant={variant}
          imageUrl="/liga/x/teams/aguilas/opengraph-image"
        />
      );
      await click(label);
      expect(fetchMock.mock.calls[0][0]).toBe("/liga/x/teams/aguilas/opengraph-image");
      expect(saved).toEqual(["aguilas-fc.png"]);
    });

    it("usa downloadFilename y avisa si falla", async () => {
      await render(
        <SocialShareButtons shareText="Hola" imageUrl="/card" downloadFilename="tabla" />
      );
      await click("Imagen 1:1");
      expect(saved).toEqual(["tabla.png"]);
      fetchMock.mockResolvedValue(image("image/png", 404));
      await click("Imagen 1:1");
      expect(statusText()).toBe("No se pudo descargar la imagen. Intenta de nuevo.");
    });
  });

  describe("PublicShareButton", () => {
    it("sin navigator.share copia la dirección actual", async () => {
      await render(<PublicShareButton title="Liga Perote" />);
      await click("Compartir");
      expect(writeText).toHaveBeenCalledWith(window.location.href);
      expect(container.textContent).toContain("Enlace copiado");
    });

    it("manda shareText junto al enlace", async () => {
      const share = vi.fn().mockResolvedValue(undefined);
      define("share", share);
      await render(<PublicShareButton title="Liga Perote" shareText="Mira la liga" />);
      await click("Compartir");
      expect(share).toHaveBeenCalledWith({
        title: "Liga Perote",
        text: "Mira la liga",
        url: window.location.href,
      });
      expect(writeText).not.toHaveBeenCalled();
    });

    it("con imageUrl descarga y adjunta la tarjeta", async () => {
      const share = vi.fn().mockResolvedValue(undefined);
      define("share", share);
      define("canShare", () => true);
      await render(<PublicShareButton title="Liga Perote" imageUrl="/card" />);
      await click("Descargar tarjeta");
      expect(saved).toEqual(["liga-perote.png"]);
      await click("Compartir");
      expect((share.mock.calls[0][0] as ShareData).files?.[0].name).toBe("liga-perote.png");
    });
  });
});
