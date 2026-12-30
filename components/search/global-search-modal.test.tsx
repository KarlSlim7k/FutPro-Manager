// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GlobalSearchModal, OPEN_SEARCH_EVENT } from "./global-search-modal";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe("GlobalSearchModal", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(async () => {
    vi.useFakeTimers();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    vi.spyOn(console, "error").mockImplementation(() => {});
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () => root.render(<GlobalSearchModal />));
    await act(async () => {
      window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
    });
  });

  afterEach(async () => {
    await act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function type(value: string) {
    const input = document.querySelector<HTMLInputElement>("input");
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setter?.call(input, value);
      input?.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
  }

  it("avisa con role=alert y no dice 'sin resultados' cuando la respuesta falla", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    await type("lig");
    const alert = document.querySelector("[role=alert]");
    expect(alert?.textContent).toContain("No se pudo completar la búsqueda");
    expect(document.body.textContent).not.toContain("No se encontraron resultados");
    expect(Array.from(document.querySelectorAll("button")).some((b) => b.textContent === "Reintentar")).toBe(true);
  });

  it("avisa cuando el fetch lanza una excepción de red", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network")));
    await type("lig");
    expect(document.querySelector("[role=alert]")).not.toBeNull();
    expect(document.body.textContent).not.toContain("No se encontraron resultados");
  });

  const press = (init: KeyboardEventInit) =>
    act(async () => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init })
      );
    });

  it("es un <dialog> modal que enfoca el campo, bloquea el scroll y cierra con Escape", async () => {
    const dialog = document.querySelector<HTMLDialogElement>('dialog[aria-label="Buscar"]');
    expect(dialog?.open).toBe(true);
    expect(document.activeElement).toBe(dialog?.querySelector("input"));
    expect(document.body.style.overflow).toBe("hidden");

    await press({ key: "Escape" });
    expect(document.querySelector("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
  });

  it("Ctrl+K lo cierra y lo reabre, y el foco vuelve a quien lo tenía", async () => {
    await press({ key: "k", ctrlKey: true });
    expect(document.querySelector("dialog")).toBeNull();

    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    await press({ key: "k", ctrlKey: true });
    expect(document.querySelector("dialog")).not.toBeNull();
    await press({ key: "Escape" });
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it("un clic en el fondo lo cierra; uno dentro del panel no", async () => {
    await act(async () => document.querySelector("input")!.click());
    expect(document.querySelector("dialog")).not.toBeNull();
    await act(async () => document.querySelector("dialog")!.click());
    expect(document.querySelector("dialog")).toBeNull();
  });

  it("sin resultados reales sigue diciendo 'No se encontraron resultados'", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ leagues: [], teams: [], players: [] }) })
    );
    await type("lig");
    expect(document.querySelector("[role=alert]")).toBeNull();
    expect(document.body.textContent).toContain("No se encontraron resultados");
  });
});
