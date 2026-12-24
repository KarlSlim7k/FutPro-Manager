import type {
  OfflineEventToSync,
  OfflineScoreToSync,
  SyncItemResult,
  SyncOfflineResult,
} from "@/app/dashboard/leagues/[slug]/matches/[matchId]/offline/actions";
import {
  getQueue,
  markRejected,
  removeFromQueue,
  type QueuedEvent,
  type QueuedItem,
  type QueuedScore,
} from "@/lib/offline/offline-queue";
import { MAX_EVENTS_PER_SYNC } from "@/lib/offline/sync-limits";

export type SendMatch = (
  leagueSlug: string,
  matchId: string,
  capturedBy: string,
  data: { events: OfflineEventToSync[]; score: OfflineScoreToSync | null }
) => Promise<SyncOfflineResult>;

export type SyncOutcome = { saved: number; error: string | null };

const NOT_SAVED = "El servidor no pudo guardar algunos cambios.";

/**
 * Sube lo pendiente partido por partido. Solo borra del dispositivo lo que el
 * servidor confirmó, y se detiene al primer fallo para no insistir sin señal.
 */
export async function syncQueue({
  userId,
  send,
  includeRejected,
}: {
  userId: string;
  send: SendMatch;
  includeRejected: boolean;
}): Promise<SyncOutcome> {
  let saved = 0;
  // Cada captura se envía una sola vez por pasada; así el ciclo siempre termina.
  const attempted = new Set<string>();

  for (;;) {
    const queue = (await getQueue(userId)).filter(
      (item) => !attempted.has(item.version) && (includeRejected || item.rejection === null)
    );
    if (queue.length === 0) return { saved, error: null };

    const { matchId, leagueSlug } = queue[0];
    const ofMatch = queue.filter((item) => item.matchId === matchId);
    const allEvents = ofMatch.filter((item): item is QueuedEvent => item.kind === "event");
    const events = allEvents.slice(0, MAX_EVENTS_PER_SYNC);
    // El resultado cierra el partido: espera a que no queden eventos por enviar.
    const score =
      allEvents.length > events.length
        ? null
        : (ofMatch.find((item): item is QueuedScore => item.kind === "score") ?? null);

    const response = await send(leagueSlug, matchId, userId, {
      events: events.map((event) => ({ id: event.key, values: event.values })),
      score: score
        ? { homeScore: score.homeScore, awayScore: score.awayScore, seenBefore: score.seenBefore }
        : null,
    });
    if (response.error) return { saved, error: response.error };

    let failed = false;
    const settle = async (item: QueuedItem, result: SyncItemResult | null | undefined) => {
      attempted.add(item.version);
      if (result?.status === "saved") {
        await removeFromQueue(item);
        saved += 1;
      } else if (result?.status === "rejected") {
        await markRejected(item, result.reason);
      } else {
        failed = true;
      }
    };
    for (const event of events) await settle(event, response.events[event.key]);
    if (score) await settle(score, response.score);

    if (failed) return { saved, error: NOT_SAVED };
  }
}
