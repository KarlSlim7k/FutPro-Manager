"use client";

import { useEffect, useState, useCallback, useSyncExternalStore, useRef } from "react";
import { WifiOff, RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import {
  getUnsyncedEvents,
  getUnsyncedScore,
  markEventAsSynced,
  markScoreAsSynced,
  clearAllOfflineSynced,
  type OfflineMatchEvent,
  type OfflineMatchScore,
} from "@/lib/offline/offline-store";
import { formatCount } from "@/lib/labels/plural";
import { syncOfflineMatchDataAction } from "@/app/dashboard/leagues/[slug]/matches/[matchId]/offline/actions";

interface OfflineStatusBannerProps {
  leagueSlug: string;
  matchId: string;
  onSyncComplete?: () => void;
}

function subscribeOnline(notify: () => void) {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
}

export function OfflineStatusBanner({
  leagueSlug,
  matchId,
  onSyncComplete,
}: OfflineStatusBannerProps) {
  const isOnline = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const syncInFlight = useRef(false);
  const [pendingEvents, setPendingEvents] = useState<OfflineMatchEvent[]>([]);
  const [pendingScore, setPendingScore] = useState<OfflineMatchScore | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  // Se conserva hasta que un intento salga bien o ya no quede nada pendiente.
  const [syncError, setSyncError] = useState<string | null>(null);

  const refreshPendingCount = useCallback(async () => {
    try {
      const [events, score] = await Promise.all([
        getUnsyncedEvents(matchId),
        getUnsyncedScore(matchId),
      ]);
      setPendingEvents(events);
      setPendingScore(score);
      if (events.length === 0 && !score) setSyncError(null);
    } catch {
      // IndexedDB might not be available
    }
  }, [matchId]);

  const handleSync = useCallback(async () => {
    if (!navigator.onLine || syncInFlight.current) return;
    if (pendingEvents.length === 0 && !pendingScore) return;

    syncInFlight.current = true;
    setIsSyncing(true);
    setSyncFeedback(null);

    try {
      const res = await syncOfflineMatchDataAction(leagueSlug, matchId, {
        events: pendingEvents.map((e) => ({
          id: e.id,
          teamId: e.teamId,
          playerId: e.playerId,
          eventType: e.eventType,
          minute: e.minute,
          notes: e.notes,
        })),
        score: pendingScore
          ? {
              homeScore: pendingScore.homeScore,
              awayScore: pendingScore.awayScore,
              status: pendingScore.status,
            }
          : null,
      });

      if (res.success) {
        // Mark synced in local store
        await Promise.all([
          ...res.syncedEventIds.map((id) => markEventAsSynced(id)),
          res.scoreSynced && pendingScore ? markScoreAsSynced(matchId) : Promise.resolve(),
        ]);
        await clearAllOfflineSynced();
        await refreshPendingCount();

        // La acción responde `success` aunque no haya podido guardar algún cambio.
        const incomplete =
          res.syncedEventIds.length < pendingEvents.length ||
          (pendingScore !== null && !res.scoreSynced);
        if (incomplete) {
          setSyncError("Algunos cambios no se pudieron subir.");
        } else {
          setSyncError(null);
          setSyncFeedback("Datos sincronizados con el servidor");
          setTimeout(() => setSyncFeedback(null), 3000);
        }
        if (onSyncComplete) onSyncComplete();
      } else {
        setSyncError(["No se pudo sincronizar.", res.error].filter(Boolean).join(" "));
      }
    } catch (err: unknown) {
      // El detalle técnico va a la consola, no a la pantalla.
      console.error("[offline] no se pudo sincronizar", err);
      setSyncError("No se pudo conectar con el servidor.");
    } finally {
      syncInFlight.current = false;
      setIsSyncing(false);
    }
  }, [leagueSlug, matchId, pendingEvents, pendingScore, onSyncComplete, refreshPendingCount]);

  useEffect(() => {
    const initialRefresh = setTimeout(() => void refreshPendingCount(), 0);

    const handleOnline = () => {
      refreshPendingCount();
    };

    window.addEventListener("online", handleOnline);

    // Periodic check for unsynced changes
    const interval = setInterval(refreshPendingCount, 5000);

    return () => {
      clearTimeout(initialRefresh);
      window.removeEventListener("online", handleOnline);
      clearInterval(interval);
    };
  }, [refreshPendingCount]);

  // Auto-sync when coming back online if pending items exist
  useEffect(() => {
    if (isOnline && (pendingEvents.length > 0 || pendingScore)) {
      // Schedule the external synchronization and cancel it if inputs change.
      const timeout = setTimeout(() => void handleSync(), 0);
      return () => clearTimeout(timeout);
    }
  }, [isOnline, pendingEvents.length, pendingScore, handleSync]);

  const totalPending = pendingEvents.length + (pendingScore ? 1 : 0);

  if (isOnline && totalPending === 0 && !syncFeedback) {
    return null; // Silent when everything is synchronized and connected
  }

  const failed = isOnline && totalPending > 0 && syncError !== null;

  return (
    <div
      className={`rounded-lg p-3 text-xs font-medium shadow-sm flex items-center justify-between gap-3 ${
        !isOnline
          ? "bg-amber-50 border border-amber-200 text-amber-800"
          : failed
          ? "bg-red-50 border border-red-200 text-red-800"
          : totalPending > 0
          ? "bg-blue-50 border border-blue-200 text-blue-800"
          : "bg-emerald-50 border border-emerald-200 text-emerald-800"
      }`}
    >
      <div className="flex items-center gap-2">
        {!isOnline ? (
          <WifiOff className="h-4 w-4 text-amber-700 flex-shrink-0" />
        ) : failed ? (
          <AlertTriangle className="h-4 w-4 text-red-700 flex-shrink-0" />
        ) : totalPending > 0 ? (
          <RefreshCw className="h-4 w-4 text-blue-700 flex-shrink-0" />
        ) : (
          <CheckCircle2 className="h-4 w-4 text-emerald-700 flex-shrink-0" />
        )}

        <span role={failed ? "alert" : undefined}>
          {!isOnline ? (
            `Modo cancha sin señal. Los cambios se guardan en este dispositivo (${formatCount(totalPending, "pendiente", "pendientes")}).`
          ) : failed ? (
            <>
              <span className="block">{syncError}</span>
              <span className="block">
                {formatCount(totalPending, "cambio sigue pendiente", "cambios siguen pendientes")} de subir.
              </span>
            </>
          ) : totalPending > 0 ? (
            `${formatCount(totalPending, "cambio pendiente", "cambios pendientes")} de subir a la nube.`
          ) : (
            syncFeedback
          )}
        </span>
      </div>

      {isOnline && totalPending > 0 && (
        <button
          type="button"
          disabled={isSyncing}
          onClick={handleSync}
          className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium text-white transition-colors duration-150 disabled:opacity-50 cursor-pointer sm:min-h-8 ${
            failed ? "bg-red-700 hover:bg-red-800" : "bg-blue-700 hover:bg-blue-800"
          }`}
        >
          <RefreshCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} />
          {isSyncing ? "Subiendo..." : "Sincronizar"}
        </button>
      )}
    </div>
  );
}
