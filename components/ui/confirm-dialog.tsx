"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { createPortal, flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

export interface ConfirmOptions {
  message: string;
  confirmLabel: string;
  title?: string;
  cancelLabel?: string;
  /** `danger` (por defecto) pinta de rojo la acción que borra o quita acceso. */
  tone?: "danger" | "primary";
}

interface ConfirmDialogProps extends ConfirmOptions {
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmDialog({
  message,
  confirmLabel,
  title = "Confirma la acción",
  cancelLabel = "Cancelar",
  tone = "danger",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const messageId = useId();

  // En `body`: así no depende de contenedores ocultos por tamaño de pantalla.
  return createPortal(
    <Dialog
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onRequestClose={onCancel}
      className="items-center justify-center bg-black/70 p-4 text-left"
    >
      <div className="max-h-full w-full max-w-md space-y-4 overflow-y-auto rounded-xl border border-gray-200 bg-white p-6 text-gray-900 shadow-lg">
        <h2 id={titleId} className="text-base font-semibold text-gray-900">
          {title}
        </h2>
        <p id={messageId} className="whitespace-pre-line break-words text-sm text-gray-600">
          {message}
        </p>
        {/* Cancelar va primero: recibe el foco al abrir. */}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            onClick={onConfirm}
            className={
              tone === "danger"
                ? "bg-red-700 hover:bg-red-800 focus-visible:ring-red-700"
                : undefined
            }
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>,
    document.body
  );
}

type Request = { options: ConfirmOptions; resolve: (accepted: boolean) => void };

/**
 * Sustituye a `window.confirm`. Hay que renderizar `confirmDialog`.
 * A diferencia de `window.confirm`, no congela la página mientras está abierto.
 */
export function useConfirmDialog() {
  const [request, setRequest] = useState<Request | null>(null);
  const requestRef = useRef<Request | null>(null);
  const approvedForm = useRef<HTMLFormElement | null>(null);

  function confirm(options: ConfirmOptions) {
    return new Promise<boolean>((resolve) => {
      requestRef.current?.resolve(false);
      requestRef.current = { options, resolve };
      setRequest(requestRef.current);
    });
  }

  function settle(accepted: boolean) {
    const current = requestRef.current;
    if (!current) return;
    requestRef.current = null;
    // Se cierra antes de resolver: el foco ya volvió cuando corre la acción.
    flushSync(() => setRequest(null));
    current.resolve(accepted);
  }

  /** Para `onSubmit`: el formulario solo se envía si se acepta. */
  async function confirmSubmit(
    event: FormEvent<HTMLFormElement>,
    getOptions: (data: FormData) => ConfirmOptions
  ) {
    const form = event.currentTarget;
    if (approvedForm.current === form) return;
    event.preventDefault();
    if (!(await confirm(getOptions(new FormData(form))))) return;
    approvedForm.current = form;
    // `requestSubmit` dispara `submit` en el acto, así que la marca dura solo este envío.
    form.requestSubmit();
    approvedForm.current = null;
  }

  const confirmDialog = request ? (
    <ConfirmDialog
      {...request.options}
      onConfirm={() => settle(true)}
      onCancel={() => settle(false)}
    />
  ) : null;

  return { confirm, confirmSubmit, confirmDialog };
}
