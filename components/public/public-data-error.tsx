"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function PublicDataError({ onRetry }: { onRetry?: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div role="alert" className="rounded-xl border border-amber-400/30 bg-amber-950/40 p-5 text-sm text-amber-100">
      <p>No pudimos cargar los datos de las ligas. El servicio está temporalmente no disponible.</p>
      <button type="button" disabled={pending} onClick={() => startTransition(() => {
        router.refresh();
        onRetry?.();
      })} className="mt-3 rounded-lg border border-amber-300/40 px-4 py-2 font-semibold disabled:opacity-50">
        {pending ? "Cargando…" : "Volver a intentar"}
      </button>
    </div>
  );
}
