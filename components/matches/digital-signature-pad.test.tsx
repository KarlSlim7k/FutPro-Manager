// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answerConfirm, confirmDialog, openDialogs, pressKey } from "@/components/ui/dialog-test-utils";
import { DigitalSignaturePad } from "./digital-signature-pad";

describe("DigitalSignaturePad", () => {
  let container: HTMLDivElement;
  let root: Root;
  const save = vi.fn();

  beforeEach(async () => {
    vi.clearAllMocks();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    // jsdom no dibuja: basta con que el lienzo acepte los trazos.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      beginPath: vi.fn(),
      moveTo: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,AA");
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () =>
      root.render(
        <DigitalSignaturePad roleName="Árbitro" signatoryName="Ana" onSaveSignature={save} />
      )
    );
  });

  afterEach(async () => {
    await act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  const button = (label: string) =>
    Array.from(document.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === label || b.getAttribute("aria-label") === label
    )!;
  const click = (label: string) => act(async () => button(label).click());
  const draw = () =>
    act(async () => {
      document.querySelector("canvas")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
  const pad = () => document.querySelector<HTMLDialogElement>('dialog[aria-label="Firma digital: Árbitro"]');

  it("sin trazo, Escape cierra y devuelve el foco al botón que abrió", async () => {
    await click("Firmar con el dedo");
    expect(pad()?.open).toBe(true);
    expect(document.activeElement).toBe(button("Cerrar"));
    expect(document.body.style.overflow).toBe("hidden");

    await pressKey("Escape");
    expect(pad()).toBeNull();
    expect(confirmDialog()).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(button("Firmar con el dedo"));
  });

  it("con un trazo, Escape y la X preguntan antes de descartarlo", async () => {
    await click("Firmar con el dedo");
    await draw();

    await pressKey("Escape");
    expect(await answerConfirm(false)).toContain("no se ha guardado");
    expect(pad()?.open).toBe(true);
    expect(button("Confirmar firma").disabled).toBe(false);

    await click("Cerrar");
    await pressKey("Escape");
    expect(pad()?.open).toBe(true);

    await click("Cerrar");
    await answerConfirm(true);
    expect(openDialogs()).toHaveLength(0);
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(button("Firmar con el dedo"));
    expect(save).not.toHaveBeenCalled();
  });

  it("Cancelar cierra sin preguntar y al reabrir el lienzo está en blanco", async () => {
    await click("Firmar con el dedo");
    await draw();
    await click("Cancelar");
    expect(openDialogs()).toHaveLength(0);

    await click("Firmar con el dedo");
    expect(button("Confirmar firma").disabled).toBe(true);
  });

  it("al confirmar la firma el foco va al botón que sustituye al que abrió", async () => {
    await click("Firmar con el dedo");
    await draw();
    await click("Confirmar firma");
    expect(save).toHaveBeenCalledTimes(1);
    expect(openDialogs()).toHaveLength(0);
    expect(document.activeElement).toBe(button("Volver a firmar"));
  });
});
