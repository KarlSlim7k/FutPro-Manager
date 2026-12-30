// @vitest-environment jsdom
import { act, type FormEvent } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useConfirmDialog } from "./confirm-dialog";
import { answerConfirm, confirmDialog, openDialogs, pressKey } from "./dialog-test-utils";

const run = vi.fn();
const submitted = vi.fn();

function Harness() {
  const { confirm, confirmSubmit, confirmDialog } = useConfirmDialog();
  return (
    <>
      <button
        type="button"
        id="borrar"
        onClick={async () => {
          if (await confirm({ message: "¿Borrar esto?", confirmLabel: "Eliminar" })) run();
        }}
      >
        Borrar
      </button>
      <form
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          void confirmSubmit(event, (data) => ({
            message: `¿Borrar ${data.get("days")} días?`,
            confirmLabel: "Eliminar",
          }));
          if (!event.defaultPrevented) {
            event.preventDefault();
            submitted();
          }
        }}
      >
        <input name="days" defaultValue="90" />
        <button type="submit">Purgar</button>
      </form>
      {confirmDialog}
    </>
  );
}

describe("useConfirmDialog", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(async () => {
    vi.clearAllMocks();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () => root.render(<Harness />));
  });

  afterEach(async () => {
    await act(() => root.unmount());
    container.remove();
  });

  const trigger = () => container.querySelector<HTMLButtonElement>("#borrar")!;
  async function open() {
    await act(async () => {
      trigger().focus();
      trigger().click();
    });
  }

  it("abre un <dialog> modal con nombre, enfoca Cancelar y bloquea el scroll", async () => {
    expect(confirmDialog()).toBeNull();
    await open();
    const dialog = confirmDialog()!;
    expect(dialog.open).toBe(true);
    const title = document.getElementById(dialog.getAttribute("aria-labelledby")!);
    expect(title?.textContent).toBe("Confirma la acción");
    expect(document.activeElement?.textContent).toBe("Cancelar");
    expect(document.body.style.overflow).toBe("hidden");
    expect(run).not.toHaveBeenCalled();
  });

  it("confirmar ejecuta la acción una vez, cierra y devuelve el foco", async () => {
    await open();
    expect(await answerConfirm(true)).toBe("¿Borrar esto?");
    expect(run).toHaveBeenCalledTimes(1);
    expect(confirmDialog()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(document.body.style.overflow).toBe("");
  });

  it("cancelar no ejecuta nada y devuelve el foco", async () => {
    await open();
    await answerConfirm(false);
    expect(run).not.toHaveBeenCalled();
    expect(openDialogs()).toHaveLength(0);
    expect(document.activeElement).toBe(trigger());
  });

  it("Escape no ejecuta nada y devuelve el foco", async () => {
    await open();
    await pressKey("Escape");
    expect(run).not.toHaveBeenCalled();
    expect(openDialogs()).toHaveLength(0);
    expect(document.activeElement).toBe(trigger());
    expect(document.body.style.overflow).toBe("");
  });

  it("el cierre nativo (atrás del sistema) tampoco ejecuta nada", async () => {
    await open();
    await act(async () => {
      confirmDialog()!.dispatchEvent(new Event("cancel", { cancelable: true }));
    });
    expect(run).not.toHaveBeenCalled();
    expect(confirmDialog()).toBeNull();
  });

  it("si el navegador lo cierra sin permitir cancelar, se toma como cancelar", async () => {
    await open();
    await act(async () => confirmDialog()!.close());
    expect(run).not.toHaveBeenCalled();
    expect(confirmDialog()).toBeNull();
  });

  it("el formulario solo se envía al aceptar, y vuelve a preguntar la siguiente vez", async () => {
    const submit = () =>
      act(async () => container.querySelector<HTMLButtonElement>("button[type=submit]")!.click());

    await submit();
    expect(await answerConfirm(false)).toBe("¿Borrar 90 días?");
    expect(submitted).not.toHaveBeenCalled();

    await submit();
    await answerConfirm(true);
    expect(submitted).toHaveBeenCalledTimes(1);

    await submit();
    expect(confirmDialog()).not.toBeNull();
    expect(submitted).toHaveBeenCalledTimes(1);
  });
});
