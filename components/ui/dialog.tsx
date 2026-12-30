"use client";

import {
  useLayoutEffect,
  useRef,
  type DialogHTMLAttributes,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { cn } from "@/lib/utils";

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])';

// Puede haber un diálogo sobre otro: el scroll vuelve cuando se cierra el último.
let scrollLocks = 0;
let overflowBeforeLock = "";

function lockScroll() {
  if (scrollLocks++ === 0) {
    overflowBeforeLock = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  return () => {
    if (--scrollLocks === 0) document.body.style.overflow = overflowBeforeLock;
  };
}

// Tras el commit: el botón que abrió puede haber sido sustituido por otro.
function restoreFocus(
  dialog: HTMLDialogElement,
  opener: HTMLElement | null,
  fallback?: RefObject<HTMLElement | null>
) {
  queueMicrotask(() => {
    if (dialog.open) return; // se volvió a montar (StrictMode)
    (opener?.isConnected ? opener : fallback?.current)?.focus();
  });
}

function keepTabInside(event: KeyboardEvent<HTMLDialogElement>) {
  const dialog = event.currentTarget;
  const focusable = dialog.querySelectorAll<HTMLElement>(FOCUSABLE);
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const edge = event.shiftKey ? first : last;

  if (document.activeElement === edge || !dialog.contains(document.activeElement)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}

export interface DialogProps
  extends Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" | "onClose" | "onCancel"> {
  /** Escape, "atrás" del sistema o clic en el fondo. Quien lo usa decide si cierra. */
  onRequestClose: () => void;
  closeOnBackdrop?: boolean;
  /** A dónde devolver el foco si el botón que abrió ya no existe o no tomó el foco. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Modal sobre `<dialog>` + `showModal()`. Está abierto mientras está montado.
 * El propio `<dialog>` es la capa oscura: `className` le da fondo y alineación,
 * y el hijo es el panel.
 */
export function Dialog({
  onRequestClose,
  closeOnBackdrop = false,
  returnFocusRef,
  className,
  onClick,
  onKeyDown,
  children,
  ...props
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const active = document.activeElement;
    const opener = active instanceof HTMLElement && active !== document.body ? active : null;

    dialog.showModal();
    dialog.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const unlock = lockScroll();

    return () => {
      unlock();
      dialog.close();
      restoreFocus(dialog, opener, returnFocusRef);
    };
  }, [returnFocusRef]);

  return (
    <dialog
      ref={ref}
      role="dialog"
      className={cn(
        "fixed inset-0 m-0 h-auto max-h-none w-auto max-w-none border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent open:flex",
        className
      )}
      onClick={(event) => {
        onClick?.(event);
        if (closeOnBackdrop && event.target === event.currentTarget) onRequestClose();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.nativeEvent.isComposing) return;
        if (event.key === "Escape") {
          // Cancelar la tecla evita el cierre nativo: cierra (o no) quien lo usa.
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) onRequestClose();
        } else if (event.key === "Tab") {
          event.stopPropagation();
          keepTabInside(event);
        }
      }}
      onCancel={(event) => {
        if (event.target !== event.currentTarget || !event.cancelable) return;
        event.preventDefault();
        onRequestClose();
      }}
      onClose={(event) => {
        const dialog = event.currentTarget;
        // El navegador puede cerrarlo sin permitir cancelar: se reabre y se pregunta.
        if (event.target !== dialog || dialog.open || !dialog.isConnected) return;
        dialog.showModal();
        onRequestClose();
      }}
      {...props}
    >
      {children}
    </dialog>
  );
}
