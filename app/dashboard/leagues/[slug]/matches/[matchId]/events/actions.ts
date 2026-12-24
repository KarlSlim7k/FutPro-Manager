"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAuditLog } from "@/lib/audit/create-audit-log";
import { saveMatchEvent, type CreateMatchEventActionState } from "@/lib/matches/save-match-event";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import { canOfficiateMatch } from "@/lib/permissions/match-permissions";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/is-uuid";

export async function createMatchEventAction(
  leagueSlug: string,
  matchId: string,
  _prevState: CreateMatchEventActionState,
  formData: FormData
): Promise<CreateMatchEventActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const values: CreateMatchEventActionState["values"] = {
    team_id: String(formData.get("team_id") ?? "").trim(),
    player_id: String(formData.get("player_id") ?? "").trim(),
    event_type: String(formData.get("event_type") ?? "").trim(),
    minute: String(formData.get("minute") ?? "").trim(),
    notes: String(formData.get("notes") ?? "").trim(),
  };

  const rawEventId = String(formData.get("event_id") ?? "");
  const result = await saveMatchEvent({
    supabase,
    userId: user.id,
    leagueSlug,
    matchId,
    values,
    eventId: isUuid(rawEventId) ? rawEventId : undefined,
  });

  if (result.status !== "saved") {
    return result.state;
  }

  revalidatePath(`/dashboard/leagues/${leagueSlug}/matches`);
  revalidatePath(`/dashboard/leagues/${leagueSlug}/matches/${matchId}`);
  revalidatePath(`/dashboard/leagues/${leagueSlug}/matches/${matchId}/events`);
  revalidatePath(`/dashboard/leagues/${leagueSlug}`);
  revalidatePath("/dashboard");

  redirect(`/dashboard/leagues/${leagueSlug}/matches/${matchId}/events`);
}

export type DeleteMatchEventState = {
  success: boolean;
  message: string | null;
};

export async function deleteMatchEventAction(
  leagueSlug: string,
  matchId: string,
  eventId: string
): Promise<DeleteMatchEventState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: leagueData, error: leagueError } = await supabase
    .from("leagues")
    .select("id")
    .eq("slug", leagueSlug)
    .maybeSingle();

  if (leagueError || !leagueData) {
    return { success: false, message: "Liga no encontrada." };
  }

  // Verificar que el partido pertenece a la liga y obtener contexto para auth.
  const { data: matchRow } = await supabase
    .from("matches")
    .select("id, league_id, status, home_team_id, away_team_id, referee_id")
    .eq("id", matchId)
    .eq("league_id", leagueData.id)
    .maybeSingle();
  if (!matchRow) {
    return { success: false, message: "Partido no encontrado en esta liga." };
  }
  // Auth app-layer (además de RLS): oficiante del partido o staff del equipo del evento.
  const permissions = await getLeaguePermissions({ supabase, userId: user.id, leagueId: leagueData.id });

  if (matchRow.status === "cancelled") {
    return { success: false, message: "No se pueden eliminar eventos de un partido cancelado." };
  }
  if (matchRow.status === "completed" && !permissions.canManageLeague) {
    return { success: false, message: "El partido ya está completado. Solo un administrador de liga puede eliminar eventos." };
  }

  // Verificar que el evento pertenece al partido (evita auditoría cross-liga).
  const { data: eventRow } = await supabase
    .from("match_events")
    .select("id, match_id, team_id")
    .eq("id", eventId)
    .eq("match_id", matchId)
    .maybeSingle();
  if (!eventRow) {
    return { success: false, message: "Evento no encontrado en este partido." };
  }

  const canOfficiate = canOfficiateMatch(permissions, user.id, matchRow.referee_id as string | null, matchId);
  const isEventTeamStaff =
    permissions.canManageLeague ||
    permissions.staffTeamIds.includes((eventRow as { team_id: string }).team_id);
  if (!canOfficiate && !isEventTeamStaff) {
    return { success: false, message: "No tienes permisos para borrar este evento." };
  }

  const { error: deleteError } = await supabase
    .from("match_events")
    .delete()
    .eq("id", eventId)
    .eq("match_id", matchId);

  if (deleteError) {
    return { success: false, message: "No tienes permisos para borrar este evento." };
  }

  await createAuditLog({
    supabase,
    actorId: user.id,
    leagueId: leagueData.id,
    action: "match.event_deleted",
    entityType: "match_event",
    entityId: eventId,
    metadata: {
      league_slug: leagueSlug,
      match_id: matchId,
    },
  });

  revalidatePath(`/dashboard/leagues/${leagueSlug}/matches/${matchId}/events`);
  revalidatePath(`/dashboard/leagues/${leagueSlug}/matches/${matchId}`);
  revalidatePath(`/dashboard/leagues/${leagueSlug}`);

  return { success: true, message: "Evento eliminado correctamente." };
}

