"use client";

import { useRef, useState } from "react";
import { PenTool, Check, RotateCcw, ShieldCheck, X } from "lucide-react";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";

interface DigitalSignaturePadProps {
  roleName: string;
  signatoryName: string;
  onSaveSignature: (signatureDataUrl: string) => void;
  existingSignatureUrl?: string | null;
}

export function DigitalSignaturePad({
  roleName,
  signatoryName,
  onSaveSignature,
  existingSignatureUrl,
}: DigitalSignaturePadProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(existingSignatureUrl || null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { confirm, confirmDialog } = useConfirmDialog();

  const [previousSignatureUrl, setPreviousSignatureUrl] = useState(existingSignatureUrl);
  if (existingSignatureUrl !== previousSignatureUrl) {
    setPreviousSignatureUrl(existingSignatureUrl);
    setSignatureUrl(existingSignatureUrl ?? null);
  }

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setIsDrawing(true);
    setHasDrawn(true);

    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#000000";

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const handleConfirmSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawn) return;

    const dataUrl = canvas.toDataURL("image/png");
    setSignatureUrl(dataUrl);
    onSaveSignature(dataUrl);
    closePad();
  };

  // El lienzo se desmonta al cerrar: el siguiente empieza en blanco.
  const closePad = () => {
    setIsOpen(false);
    setIsDrawing(false);
    setHasDrawn(false);
  };

  // Escape y la X no deben perder en silencio una firma a medias.
  const requestClose = async () => {
    if (
      hasDrawn &&
      !(await confirm({
        title: "¿Descartar la firma?",
        message: "La firma que trazaste no se ha guardado.",
        confirmLabel: "Descartar",
        cancelLabel: "Seguir firmando",
      }))
    ) {
      return;
    }
    closePad();
  };

  return (
    <div className="flex flex-col items-center">
      {signatureUrl ? (
        <div className="flex flex-col items-center group relative">
          <div className="h-16 w-32 relative flex items-center justify-center border-b border-gray-800">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={signatureUrl} alt={`Firma ${roleName}`} className="max-h-full max-w-full object-contain" />
          </div>
          <div className="text-xs text-emerald-700 font-medium flex items-center gap-1 mt-0.5 print:hidden">
            <ShieldCheck className="h-4 w-4" aria-hidden />
            Firma digitalizada
          </div>
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setIsOpen(true)}
            className="min-h-11 text-xs text-gray-600 hover:text-gray-900 underline print:hidden cursor-pointer"
          >
            Volver a firmar
          </button>
        </div>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen(true)}
          className="print:hidden inline-flex min-h-11 items-center gap-2 rounded-lg border border-dashed border-emerald-600/50 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition-colors duration-150 cursor-pointer"
        >
          <PenTool className="h-4 w-4 shrink-0" aria-hidden />
          Firmar con el dedo
        </button>
      )}

      {/* Signature Modal */}
      {isOpen && (
        <Dialog
          aria-label={`Firma digital: ${roleName}`}
          onRequestClose={() => void requestClose()}
          returnFocusRef={triggerRef}
          className="items-center justify-center bg-black/75 p-4 backdrop-blur-sm print:hidden!"
        >
          <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 text-gray-900 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <div>
                <h3 className="font-semibold text-base text-gray-900 flex items-center gap-2">
                  <PenTool className="h-4 w-4 text-gray-500" aria-hidden />
                  Rúbrica táctil digital
                </h3>
                <p className="text-xs text-gray-600">
                  {roleName}: <strong className="font-medium text-gray-900">{signatoryName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => void requestClose()}
                aria-label="Cerrar"
                className="flex h-11 w-11 shrink-0 items-center justify-center text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-gray-600">
              Traza tu firma con el dedo o un lápiz táctil dentro del recuadro blanco:
            </p>

            <div className="rounded-xl border-2 border-dashed border-gray-400 bg-white p-2 overflow-hidden shadow-inner">
              <canvas
                ref={canvasRef}
                width={360}
                height={160}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                className="w-full h-40 touch-none cursor-crosshair bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={clearCanvas}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
                Limpiar trazo
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closePad}
                  className="min-h-11 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!hasDrawn}
                  onClick={handleConfirmSignature}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-40 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  Confirmar firma
                </button>
              </div>
            </div>
          </div>
        </Dialog>
      )}
      {confirmDialog}
    </div>
  );
}
