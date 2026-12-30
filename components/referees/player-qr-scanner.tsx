"use client";

import { useState } from "react";
import { Lightbulb, QrCode, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function PlayerQrScanner({ className }: { className?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const isVerifying = false;

  const handleVerify = () => {
    if (!query.trim()) return;
    // Extract ID if a full URL was scanned/pasted
    let cleanId = query.trim();
    if (cleanId.includes("/credencial/")) {
      cleanId = cleanId.split("/credencial/")[1].split("?")[0].split("/")[0];
    }
    // Navigate directly in a clean new tab or current window
    window.open(`/credencial/${cleanId}`, "_blank");
  };

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => setIsOpen(true)}
        className={cn("min-h-11 gap-2 sm:min-h-9", className)}
      >
        <QrCode className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
        <span>Validar credencial QR</span>
      </Button>

      {isOpen && (
        <Dialog
          aria-labelledby="player-qr-scanner-title"
          onRequestClose={() => setIsOpen(false)}
          className="items-center justify-center bg-black/70 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-xl border border-gray-200 bg-white p-6 text-gray-900 shadow-lg">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h3
                id="player-qr-scanner-title"
                className="flex items-center gap-2 text-base font-semibold text-gray-900"
              >
                <QrCode className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
                Validador de jugador anti-cachirul
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Cerrar validador"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <p className="text-xs text-gray-600">
              Escanea con tu lector de cámara o pega la URL / folio de la credencial digital para verificar de inmediato si el jugador está inscrito y habilitado para disputar el encuentro.
            </p>

            <div className="space-y-2">
              <label
                htmlFor="player-qr-scanner-input"
                className="block text-xs font-medium text-gray-600"
              >
                Folio o enlace escaneado
              </label>
              <div className="flex gap-2">
                <input
                  id="player-qr-scanner-input"
                  type="text"
                  placeholder="Pega el enlace o folio de la credencial"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleVerify();
                  }}
                  className="h-11 min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:border-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={!query.trim() || isVerifying}
                  onClick={handleVerify}
                  className="h-11 gap-2"
                >
                  <Search className="h-4 w-4" aria-hidden />
                  Verificar
                </Button>
              </div>
            </div>

            <div className="space-y-1 rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
              <p className="flex items-center gap-2 font-medium text-gray-900">
                <Lightbulb className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
                Consejo de cancha
              </p>
              <p>
                Los capitanes o delegados pueden mostrar el código QR en la pantalla de su celular desde su panel de equipo. Al escanearlo con la cámara nativa de tu teléfono, te abrirá directamente la ficha con fotografía y el estatus disciplinario oficial.
              </p>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
