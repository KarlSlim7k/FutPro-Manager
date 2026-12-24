import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

interface LoadErrorNoticeProps {
  title: string;
  description?: string;
  className?: string;
}

/**
 * Aviso de "no se pudo cargar" para el dashboard (tema claro).
 * Distingue un fallo de carga de una lista realmente vacía.
 */
export function LoadErrorNotice({
  title,
  description = "Recarga la página para intentarlo de nuevo.",
  className,
}: LoadErrorNoticeProps) {
  return (
    <EmptyState
      title={title}
      description={description}
      className={cn("border-amber-300 bg-amber-50", className)}
    />
  );
}
