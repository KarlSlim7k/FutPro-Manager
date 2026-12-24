import { unstable_rethrow } from "next/navigation";

/**
 * Envía el formulario y, si no se puede confirmar que llegó, lo guarda en el
 * dispositivo. Devuelve `null` cuando quedó en la cola.
 */
export async function submitOrQueue<T>({
  submit,
  queue,
  queueFirst = false,
}: {
  submit: () => Promise<T>;
  queue: () => Promise<void>;
  /** Hay capturas anteriores del mismo partido que deben subir antes. */
  queueFirst?: boolean;
}): Promise<T | null> {
  if (navigator.onLine && !queueFirst) {
    try {
      return await submit();
    } catch (error) {
      // La redirección de Next tras guardar también llega como excepción.
      unstable_rethrow(error);
      console.error("[offline] el envío falló; se guarda en el dispositivo", error);
    }
  }
  await queue();
  return null;
}

export const QUEUED_MESSAGE = "Guardado en este dispositivo. Se sube solo al haber señal; el aviso de arriba te dice si falta algo.";
export const QUEUE_FAILED_MESSAGE =
  "No hay conexión y este dispositivo no permite guardar. Anótalo y vuelve a intentarlo cuando haya señal.";
