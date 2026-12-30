"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, ChevronDown, RefreshCw, WifiOff } from "lucide-react";
import { syncOfflineMatchDataAction } from "@/app/dashboard/leagues/[slug]/matches/[matchId]/offline/actions";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatCount } from "@/lib/labels/plural";
import {
  getQueue,
  removeFromQueue,
  subscribeToQueue,
  type QueuedItem,
} from "@/lib/offline/offline-queue";
import { syncQueue } from "@/lib/offline/sync-queue";
import { cn } from "@/lib/utils";

const FIRST_RETRY_MS = 15_000;
const MAX_RETRY_MS = 5 * 60_000;

function subscribeOnline(notify: () => void) {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
}

const TONES = {
  offline: { box: "border-amber-200 bg-amber-50 text-amber-800", Icon: WifiOff },
  failed: { box: "border-red-200 bg-red-50 text-red-800", Icon: AlertTriangle },
  pending: { box: "border-blue-200 bg-blue-50 text-blue-800", Icon: RefreshCw },
  saved: { box: "border-emerald-200 bg-emerald-50 text-emerald-800", Icon: CheckCircle2 },
} as const;

/**
 * Avisa de la falta de señal y sube lo capturado sin ella. Vive en el layout del
 * panel para que se suba aunque nadie vuelva a abrir la página del partido.
 */
export function OfflineStatusBanner({ userId }: { userId: string }) {
  const router = useRouter();
  const isOnline = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const [items, setItems] = useState<QueuedItem[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const inFlight = useRef(false);
  const runAgain = useRef(false);
  // Mientras se pregunta si descartar, no se sube: la respuesta llegaría tarde.
  const holdSync = useRef(false);
  const heldSync = useRef(false);
  const { confirm, confirmDialog } = useConfirmDialog();
  const retryDelay = useRef(FIRST_RETRY_MS);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const refresh = useCallback(async () => {
    try {
      const queue = await getQueue(userId);
      setItems(queue);
      return queue;
    } catch {
      // Sin IndexedDB no hay nada guardado; el formulario ya avisa al capturar.
      return [];
    }
  }, [userId]);

  const sync = useCallback(
    async (includeRejected = false) => {
      if (holdSync.current) {
        heldSync.current = true;
        return;
      }
      if (inFlight.current) {
        runAgain.current = true;
        return;
      }
      inFlight.current = true;
      clearTimeout(retryTimer.current);

      try {
        const queue = await refresh();
        const hasWork = queue.some((item) => includeRejected || item.rejection === null);
        if (!hasWork || !navigator.onLine) return;

        setIsSyncing(true);
        setSavedCount(0);
        let failure: string | null;
        let saved = 0;
        try {
          const outcome = await syncQueue({ userId, send: syncOfflineMatchDataAction, includeRejected });
          failure = outcome.error;
          saved = outcome.saved;
        } catch (cause: unknown) {
          // El detalle técnico va a la consola, no a la pantalla.
          console.error("[offline] no se pudo sincronizar", cause);
          failure = "No se pudo conectar con el servidor.";
        }

        setError(failure);
        if (failure) {
          const delay = retryDelay.current;
          retryDelay.current = Math.min(delay * 2, MAX_RETRY_MS);
          retryTimer.current = setTimeout(() => void syncRef.current(), delay);
        } else {
          retryDelay.current = FIRST_RETRY_MS;
        }
        const remaining = await refresh();
        if (saved > 0) {
          if (remaining.length === 0) setSavedCount(saved);
          router.refresh();
        }
      } finally {
        inFlight.current = false;
        setIsSyncing(false);
        if (runAgain.current) {
          runAgain.current = false;
          void syncRef.current();
        }
      }
    },
    [refresh, router, userId]
  );
  // El reintento programado debe usar siempre la última versión de `sync`.
  const syncRef = useRef(sync);

  useEffect(() => {
    syncRef.current = sync;
    const run = () => void sync();
    const runFresh = () => {
      retryDelay.current = FIRST_RETRY_MS;
      run();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") run();
    };
    const first = setTimeout(run, 0);
    const unsubscribe = subscribeToQueue(run);
    window.addEventListener("online", runFresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(first);
      clearTimeout(retryTimer.current);
      unsubscribe();
      window.removeEventListener("online", runFresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [sync]);

  useEffect(() => {
    if (savedCount === 0) return;
    const timeout = setTimeout(() => setSavedCount(0), 5000);
    return () => clearTimeout(timeout);
  }, [savedCount]);

  const discard = async (item: QueuedItem) => {
    holdSync.current = true;
    try {
      const confirmed = await confirm({
        message: `¿Descartar "${item.summary}"? No se guardará en el partido.`,
        confirmLabel: "Descartar",
      });
      if (!confirmed) return;
      await removeFromQueue(item);
      await refresh();
    } finally {
      holdSync.current = false;
      if (heldSync.current) {
        heldSync.current = false;
        void syncRef.current();
      }
    }
  };

  const rejected = items.filter((item) => item.rejection !== null).length;
  const waiting = items.length - rejected;

  // El diálogo se conserva aunque el aviso ya no tenga nada que mostrar.
  if (isOnline && items.length === 0 && savedCount === 0) return <>{confirmDialog}</>;

  const tone = !isOnline
    ? "offline"
    : rejected > 0 || error
      ? "failed"
      : waiting > 0
        ? "pending"
        : "saved";
  const { box, Icon } = TONES[tone];

  const messages: string[] = [];
  if (!isOnline) {
    messages.push(
      items.length > 0
        ? `Sin señal. ${formatCount(items.length, "cambio guardado", "cambios guardados")} en este dispositivo.`
        : "Sin señal. En la pantalla que tengas abierta puedes registrar eventos o el resultado final; se guardan en este dispositivo.",
      "No cierres ni recargues esta página: sin señal no volverá a abrir."
    );
  } else if (items.length > 0) {
    if (rejected > 0) {
      messages.push(`${formatCount(rejected, "cambio no se pudo", "cambios no se pudieron")} guardar en el partido.`);
    }
    if (error) messages.push(error);
    if (waiting > 0) {
      messages.push(`${formatCount(waiting, "cambio pendiente", "cambios pendientes")} de subir.`);
    }
  } else {
    messages.push(`${formatCount(savedCount, "cambio subido", "cambios subidos")}.`);
  }

  return (
    <>
      <div className={cn("mb-4 rounded-lg border p-3 text-sm print:hidden", box)}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2">
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <div role={tone === "failed" ? "alert" : "status"}>
              {messages.map((message) => (
                <p key={message}>{message}</p>
              ))}
            </div>
          </div>
          {isOnline && items.length > 0 ? (
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void sync(true)}
              className={cn(
                "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-3 text-sm font-medium text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 sm:min-h-9",
                tone === "failed"
                  ? "bg-red-700 hover:bg-red-800 focus-visible:ring-red-700"
                  : "bg-blue-700 hover:bg-blue-800 focus-visible:ring-blue-700"
              )}
            >
              <RefreshCw className={cn("h-4 w-4", isSyncing && "motion-safe:animate-spin")} aria-hidden />
              {isSyncing ? "Subiendo..." : "Reintentar"}
            </button>
          ) : null}
        </div>

        {items.length > 0 ? (
          <details className="group mt-1" open={rejected > 0 || undefined}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-lg font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current sm:min-h-8 [&::-webkit-details-marker]:hidden">
              Ver cambios
              <ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="divide-y divide-current/15">
              {items.map((item) => (
                <li key={item.key} className="flex items-center justify-between gap-3 py-1">
                  <div className="min-w-0 break-words">
                    <p>
                      <span className="font-medium">{item.summary}</span> · {item.matchLabel}
                    </p>
                    {item.rejection ? <p>{item.rejection}</p> : null}
                  </div>
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() => void discard(item)}
                    className="min-h-11 shrink-0 cursor-pointer rounded-lg px-2 font-medium underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current disabled:opacity-50 sm:min-h-8"
                  >
                    Descartar
                  </button>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
      {confirmDialog}
    </>
  );
}
