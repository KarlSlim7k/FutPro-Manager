// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answerConfirm, confirmDialog, pressKey } from "@/components/ui/dialog-test-utils";
import { ImageCropperModal } from "./image-cropper-modal";

const file = new File(["x"], "foto.png", { type: "image/png" });

describe("ImageCropperModal", () => {
  let container: HTMLDivElement;
  let root: Root;
  const close = vi.fn();

  beforeEach(async () => {
    vi.clearAllMocks();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () =>
      root.render(
        <ImageCropperModal file={file} isOpen onClose={close} onCropComplete={vi.fn()} />
      )
    );
  });

  afterEach(async () => {
    await act(() => root.unmount());
    container.remove();
  });

  const button = (label: string) =>
    Array.from(document.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === label || b.getAttribute("aria-label") === label
    )!;
  const click = (label: string) => act(async () => button(label).click());

  it("es un <dialog> con nombre y sin cambios Escape lo cierra", async () => {
    const dialog = document.querySelector<HTMLDialogElement>('dialog[aria-labelledby="cropper-title"]');
    expect(dialog?.open).toBe(true);
    await pressKey("Escape");
    expect(close).toHaveBeenCalledTimes(1);
    expect(confirmDialog()).toBeNull();
  });

  it("con el encuadre cambiado, Escape pregunta antes de descartarlo", async () => {
    await click("Aumentar zoom");
    await pressKey("Escape");
    expect(await answerConfirm(false)).toContain("no se han aplicado");
    expect(close).not.toHaveBeenCalled();

    await click("Cerrar");
    await answerConfirm(true);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("el botón Cancelar descarta sin preguntar", async () => {
    await click("Aumentar zoom");
    await click("Cancelar");
    expect(confirmDialog()).toBeNull();
    expect(close).toHaveBeenCalledTimes(1);
  });
});
