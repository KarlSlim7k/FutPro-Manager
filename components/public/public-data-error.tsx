"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { PublicButton } from "@/components/public/public-button";

export function PublicDataError({ onRetry }: { onRetry?: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div
      role="alert"
      className="rounded-2xl border border-pub-line bg-pub-card p-5 text-sm sm:p-6"
    >
      <p className="leading-6 text-pub-ink">
        No pudimos cargar los datos de las ligas. El servicio está temporalmente no disponible.
      </p>
      <PublicButton
        variant="secondary"
        disabled={pending}
        onClick={() =>
          startTransition(() => {
            router.refresh();
            onRetry?.();
          })
        }
        className="mt-4"
      >
        {pending ? "Cargando…" : "Volver a intentar"}
      </PublicButton>
    </div>
  );
}
