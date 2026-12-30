import { act } from "react";

/** Ayudas para tests jsdom con los modales de `components/ui`. */
export const confirmDialog = () =>
  document.querySelector<HTMLDialogElement>("dialog[role=alertdialog]");

export const openDialogs = () =>
  Array.from(document.querySelectorAll<HTMLDialogElement>("dialog[open]"));

/** Pulsa aceptar o cancelar en la confirmación abierta y devuelve su mensaje. */
export async function answerConfirm(accept: boolean) {
  const dialog = confirmDialog();
  if (!dialog) throw new Error("No se abrió la confirmación.");
  const message = document.getElementById(dialog.getAttribute("aria-describedby")!)!.textContent!;
  const [cancel, confirm] = dialog.querySelectorAll("button");
  await act(async () => (accept ? confirm : cancel).click());
  return message;
}

export async function pressKey(key: string, init: KeyboardEventInit = {}) {
  await act(async () => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
    );
  });
}
