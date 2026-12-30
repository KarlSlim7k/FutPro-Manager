// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDialogs, pressKey } from "@/components/ui/dialog-test-utils";
import { PlayerQrScanner } from "./player-qr-scanner";

describe("PlayerQrScanner", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () => root.render(<PlayerQrScanner />));
  });

  afterEach(async () => {
    await act(() => root.unmount());
    container.remove();
  });

  const trigger = () => container.querySelector("button")!;
  const open = () =>
    act(async () => {
      trigger().focus();
      trigger().click();
    });

  it("abre un <dialog> con nombre y Escape lo cierra devolviendo el foco", async () => {
    await open();
    const [dialog] = openDialogs();
    const title = document.getElementById(dialog.getAttribute("aria-labelledby")!);
    expect(title?.textContent).toContain("Validador de jugador");
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");

    await pressKey("Escape");
    expect(openDialogs()).toHaveLength(0);
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(trigger());
  });

  it("el botón Cerrar también lo cierra", async () => {
    await open();
    await act(async () =>
      document.querySelector<HTMLButtonElement>('button[aria-label="Cerrar validador"]')!.click()
    );
    expect(openDialogs()).toHaveLength(0);
  });
});
