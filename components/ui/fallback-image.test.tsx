// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FallbackImage } from "./fallback-image";

const URL_A = "https://fotos.example.test/a.png";
const URL_B = "https://fotos.example.test/b.png";

describe("FallbackImage", () => {
  let container: HTMLDivElement;
  let root: Root;

  const render = (src: string | null) =>
    act(async () =>
      root.render(
        <FallbackImage src={src} alt="Escudo" width={24} height={24} fallback={<span>AB</span>} />
      )
    );
  const image = () => container.querySelector("img");
  const fail = () => act(async () => void image()!.dispatchEvent(new Event("error")));

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it("pide la URL tal cual, con dimensiones y carga diferida", async () => {
    await render(URL_A);

    expect(image()!.getAttribute("src")).toBe(URL_A);
    expect(image()!.getAttribute("width")).toBe("24");
    expect(image()!.getAttribute("height")).toBe("24");
    expect(image()!.getAttribute("loading")).toBe("lazy");
  });

  it("muestra el respaldo si no hay URL", async () => {
    await render(null);

    expect(image()).toBeNull();
    expect(container.textContent).toBe("AB");
  });

  it("muestra el respaldo si falla y vuelve a intentar con otra URL", async () => {
    await render(URL_A);
    await fail();

    expect(image()).toBeNull();
    expect(container.textContent).toBe("AB");

    await render(URL_B);

    expect(image()!.getAttribute("src")).toBe(URL_B);
  });

  it("vuelve a pedir una imagen que ya había fallado antes de montar", async () => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(0);
    const assigned = vi.spyOn(HTMLImageElement.prototype, "src", "set");

    await render(URL_A);

    expect(assigned).toHaveBeenCalledWith(URL_A);
  });
});
