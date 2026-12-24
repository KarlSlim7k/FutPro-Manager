"use server";

import { revalidatePath } from "next/cache";
import { createAuditLog } from "@/lib/audit/create-audit-log";
import { isUuid } from "@/lib/is-uuid";
import { saveMatchEvent } from "@/lib/matches/save-match-event";
import { saveMatchResult } from "@/lib/matches/save-match-result";
import { createClient } from "@/lib/supabase/server";
import { MAX_EVENTS_PER_SYNC } from "@/lib/offline/sync-limits";

export type OfflineEventToSync = {
  id: string;
  values: {
    team_id: string;
    player_id: string;
    event_type: string;
    minute: string;
    notes: string;
  };
};

export type OfflineScoreToSync = {
  homeScore: number;
  awayScore: number;
  seenBefore: { homeScore: number; awayScore: number; status: string };
};

/** `rejected`: el servidor no lo acepta. `failed`: hay que volver a intentarlo. */
export type SyncItemResult =
  | { status: "saved" }
  | { status: "rejected"; reason: string }
  | { status: "failed" };

export type SyncOfflineResult = {
  /** Impide subir nada (sesión terminada u otra cuenta). */
  error: string | null;
  events: Record<string, SyncItemResult>;
  score: SyncItemResult | null;
};

function firstMessage(state: {
  formError: string | null;
  fieldErrors: Partial<Record<string, string>>;
}): string {
  return state.formError ?? Object.values(state.fieldErrors)[0] ?? "El servidor no lo aceptó.";
}

export async function syncOfflineMatchDataAction(
  leagueSlug: string,
  matchId: string,
  capturedBy: string,
  data: { events: OfflineEventToSync[]; score: OfflineScoreToSync | null }
): Promise<SyncOfflineResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Sin redirigir: quien está en la cancha no debe perder la pantalla abierta.
  if (!user) {
    return { error: "Tu sesión terminó. Vuelve a iniciar sesión para subirlos.", events: {}, score: null };
  }
  if (user.id !== capturedBy) {
    return { error: "Estos cambios se capturaron con otra cuenta.", events: {}, score: null };
  }

  const events: Record<string, SyncItemResult> = {};
  // De uno en uno: que falle un evento no impide guardar los demás.
  for (const event of data.events.slice(0, MAX_EVENTS_PER_SYNC)) {
    if (!isUuid(event.id)) {
      events[event.id] = { status: "rejected", reason: "El evento no es válido." };
      continue;
    }
    try {
      const result = await saveMatchEvent({
        supabase,
        userId: user.id,
        leagueSlug,
        matchId,
        eventId: event.id,
        values: {
          team_id: String(event.values.team_id ?? "").trim(),
          player_id: String(event.values.player_id ?? "").trim(),
          event_type: String(event.values.event_type ?? "").trim(),
          minute: String(event.values.minute ?? "").trim(),
          notes: String(event.values.notes ?? "").trim(),
        },
      });
      events[event.id] =
        result.status === "rejected"
          ? { status: "rejected", reason: firstMessage(result.state) }
          : { status: result.status };
    } catch (error) {
      console.error("[offline] no se pudo guardar el evento", error);
      events[event.id] = { status: "failed" };
    }
  }

  // El resultado va al final: cierra el partido, y un árbitro ya no puede
  // agregar eventos a un partido finalizado.
  let score: SyncItemResult | null = null;
  if (data.score) {
    const eventsPending =
      data.events.length > MAX_EVENTS_PER_SYNC ||
      Object.values(events).some((result) => result.status === "failed");
    score = { status: "failed" };
    if (!eventsPending) {
      try {
        const result = await saveMatchResult({
          supabase,
          userId: user.id,
          leagueSlug,
          matchId,
          values: {
            home_score: String(data.score.homeScore),
            away_score: String(data.score.awayScore),
          },
          seenBefore: data.score.seenBefore,
        });
        score =
          result.status === "rejected"
            ? { status: "rejected", reason: firstMessage(result.state) }
            : { status: result.status };
      } catch (error) {
        console.error("[offline] no se pudo guardar el resultado", error);
      }
    }
  }

  const syncedEvents = Object.values(events).filter((result) => result.status === "saved").length;
  const scoreSynced = score?.status === "saved";

  if (syncedEvents > 0 || scoreSynced) {
    const { data: match } = await supabase
      .from("matches")
      .select("league_id")
      .eq("id", matchId)
      .maybeSingle();
    await createAuditLog({
      supabase,
      actorId: user.id,
      leagueId: (match?.league_id as string | undefined) ?? null,
      entityType: "match",
      entityId: matchId,
      action: "match.offline_synced",
      metadata: { syncedEvents, scoreSynced },
    });

    revalidatePath(`/dashboard/leagues/${leagueSlug}/matches/${matchId}`);
    revalidatePath(`/dashboard/leagues/${leagueSlug}/matches/${matchId}/events`);
    revalidatePath(`/dashboard/leagues/${leagueSlug}/matches`);
    revalidatePath(`/dashboard/leagues/${leagueSlug}/standings`);
    revalidatePath(`/dashboard/leagues/${leagueSlug}`);
    revalidatePath("/dashboard");
    revalidatePath(`/liga/${leagueSlug}/matches/${matchId}`);
    revalidatePath(`/liga/${leagueSlug}/standings`);
    revalidatePath(`/liga/${leagueSlug}`);
  }

  return { error: null, events, score };
}
