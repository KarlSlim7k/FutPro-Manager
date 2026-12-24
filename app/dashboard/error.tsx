"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";

export default function DashboardError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    // El detalle va a la consola; en pantalla no se muestran mensajes técnicos.
    console.error(error);
  }, [error]);

  return (
    <section role="alert">
      <PageHeader
        title="No se pudo cargar esta página"
        description="Revisa tu conexión y vuelve a intentarlo. Si sigue sin cargar, regresa al panel."
        action={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <Button onClick={() => retry()} className="hover:bg-emerald-800">
              Reintentar
            </Button>
            <TextLink href="/dashboard" className="min-h-11 justify-center">
              Ir al panel
            </TextLink>
          </div>
        }
      />
    </section>
  );
}
