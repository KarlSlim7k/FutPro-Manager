"use client";

import { useState } from "react";
import { Copy } from "lucide-react";

/** Copia el ID del usuario; sirve para filtrar la auditoría por usuario. */
export function CopyIdButton({ id, userName }: { id: string; userName: string }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  async function copy() {
    setResult(null);
    try {
      await navigator.clipboard.writeText(id);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  return (
    <div className="flex flex-col items-start">
      <button
        type="button"
        onClick={copy}
        aria-label={`Copiar ID de ${userName}`}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-xs font-medium text-gray-500 transition-colors duration-150 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 md:min-h-0 md:py-0.5"
      >
        <Copy className="h-4 w-4" aria-hidden />
        Copiar ID
      </button>
      {/* La región existe desde el inicio para que el lector de pantalla anuncie el cambio. */}
      <span role="status" className="text-xs text-gray-600">
        {result === "copied" ? "ID copiado" : null}
        {result === "failed" ? "No se pudo copiar; selecciónalo a mano" : null}
      </span>
      {result === "failed" ? <span className="select-all font-mono text-xs text-gray-600">{id}</span> : null}
    </div>
  );
}
