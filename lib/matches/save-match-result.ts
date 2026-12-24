import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit/create-audit-log";
import { isPermanentDatabaseError } from "@/lib/matches/database-error";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import { canOfficiateMatch } from "@/lib/permissions/match-permissions";
import { recalculateStandingsForSeason } from "@/lib/standings/recalculate-standings";

type UpdateMatchResultField = "home_score" | "away_score";

export type UpdateMatchResultActionState = {
  values: {
    home_score: string;
    away_score: string;
  };
  fieldErrors: Partial<Record<UpdateMatchResultField, string>>;
  formError: string | null;
  success: boolean;
  standingsWarning: string | null;
};

/** `rejected`: reintentar no sirve. `failed`: puede funcionar más tarde. */
export type SaveMatchResultResult =
  | { status: "saved"; seasonSlug: string | null; standingsUpdated: boolean }
  | { status: "rejected" | "failed"; state: UpdateMatchResultActionState };

function rejected(state: UpdateMatchResultActionState): SaveMatchResultResult {
  return { status: "rejected", state };
}

function mapUpdateErrorMessage(code?: string, message?: string | null, details?: string | null) {
  const normalizedErrorText = `${message ?? ""} ${details ?? ""}`.toLowerCase();

  if (code === "42501") {
    return "No tienes permisos para capturar el resultado de este partido.";
  }

  if (
    normalizedErrorText.includes("row-level security") ||
    normalizedErrorText.includes("permission denied")
  ) {
    return "No tienes permisos para capturar el resultado de este partido.";
  }

  return "No se pudo capturar el resultado. Inténtalo nuevamente.";
}

function validateScore(rawScore: string, fieldLabel: string) {
  if (!rawScore) {
    return `${fieldLabel} es obligatorio.`;
  }

  if (!/^\d+$/.test(rawScore)) {
    return `${fieldLabel} debe ser un número entero entre 0 y 99.`;
  }

  const parsedScore = Number.parseInt(rawScore, 10);
  if (!Number.isInteger(parsedScore) || parsedScore < 0 || parsedScore > 99) {
    return `${fieldLabel} debe ser un número entero entre 0 y 99.`;
  }

  return null;
}

/**
 * Valida y guarda el resultado final. La usan el formulario y la subida de lo
 * capturado sin señal, para que las dos apliquen las mismas reglas.
 */
export async function saveMatchResult({
  supabase,
  userId,
  leagueSlug,
  matchId,
  values,
  seenBefore,
}: {
  supabase: SupabaseClient;
  userId: string;
  leagueSlug: string;
  matchId: string;
  values: UpdateMatchResultActionState["values"];
  /** Cómo estaba el partido al capturar sin señal: evita pisar un cambio posterior. */
  seenBefore?: { homeScore: number; awayScore: number; status: string };
}): Promise<SaveMatchResultResult> {
  const fieldErrors: Partial<Record<UpdateMatchResultField, string>> = {};

  const homeScoreError = validateScore(values.home_score, "El marcador del equipo local");
  const awayScoreError = validateScore(values.away_score, "El marcador del equipo visitante");

  if (homeScoreError) {
    fieldErrors.home_score = homeScoreError;
  }

  if (awayScoreError) {
    fieldErrors.away_score = awayScoreError;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return rejected({
      values,
      fieldErrors,
      formError: null,
      success: false,
      standingsWarning: null,
    });
  }

  const homeScore = Number.parseInt(values.home_score, 10);
  const awayScore = Number.parseInt(values.away_score, 10);

  const { data: leagueData, error: leagueError } = await supabase
    .from("leagues")
    .select("id")
    .eq("slug", leagueSlug)
    .maybeSingle();

  if (leagueError) {
    throw leagueError;
  }

  if (!leagueData) {
    return rejected({
      values,
      fieldErrors: {},
      formError: "Liga no encontrada o sin acceso para capturar resultados.",
      success: false,
      standingsWarning: null,
    });
  }

  const { data: matchData, error: matchError } = await supabase
    .from("matches")
    .select("id, season_id, status, home_score, away_score, home_team_id, away_team_id, referee_id")
    .eq("id", matchId)
    .eq("league_id", leagueData.id)
    .maybeSingle();

  if (matchError) {
    throw matchError;
  }

  if (!matchData) {
    return rejected({
      values,
      fieldErrors: {},
      formError: "Partido no encontrado o sin acceso para capturar resultado.",
      success: false,
      standingsWarning: null,
    });
  }

  const permissions = await getLeaguePermissions({
    supabase,
    userId,
    leagueId: leagueData.id,
  });

  if (!canOfficiateMatch(permissions, userId, (matchData.referee_id as string | null) ?? null, matchId)) {
    return rejected({
      values,
      fieldErrors: {},
      formError: "No tienes permisos para capturar el resultado de este partido.",
      success: false,
      standingsWarning: null,
    });
  }

  if (seenBefore) {
    const isClosed = matchData.status === "completed" || matchData.status === "cancelled";
    const sameScore = matchData.home_score === homeScore && matchData.away_score === awayScore;
    if (matchData.status === "completed" && sameScore) {
      return { status: "saved", seasonSlug: null, standingsUpdated: true };
    }
    const changedMeanwhile =
      matchData.status !== seenBefore.status ||
      matchData.home_score !== seenBefore.homeScore ||
      matchData.away_score !== seenBefore.awayScore;
    if (isClosed && changedMeanwhile) {
      return rejected({
        values,
        fieldErrors: {},
        formError:
          matchData.status === "cancelled"
            ? "El partido se canceló mientras no tenías señal."
            : `Alguien ya registró otro resultado para este partido (${matchData.home_score}-${matchData.away_score}).`,
        success: false,
        standingsWarning: null,
      });
    }
  }

  if (matchData.status === "completed" && !permissions.canManageLeague) {
    return rejected({
      values,
      fieldErrors: {},
      formError: "El partido ya está completado. Solo un administrador de liga puede modificar el resultado.",
      success: false,
      standingsWarning: null,
    });
  }

  if (matchData.status === "cancelled" && !permissions.canManageLeague) {
    return rejected({
      values,
      fieldErrors: {},
      formError: "Solo un administrador puede editar un partido cancelado.",
      success: false,
      standingsWarning: null,
    });
  }

  const { data: teamsData, error: teamsError } = await supabase
    .from("teams")
    .select("id")
    .in("id", [matchData.home_team_id, matchData.away_team_id])
    .eq("league_id", leagueData.id);

  if (teamsError) {
    throw teamsError;
  }

  if (!teamsData || teamsData.length < 2) {
    return rejected({
      values,
      fieldErrors: {},
      formError: "No se puede capturar resultado porque el partido no tiene ambos equipos válidos.",
      success: false,
      standingsWarning: null,
    });
  }

  const { data: seasonData, error: seasonError } = await supabase
    .from("seasons")
    .select("slug")
    .eq("id", matchData.season_id)
    .eq("league_id", leagueData.id)
    .maybeSingle();

  if (seasonError) {
    throw seasonError;
  }

  const { data: updatedRows, error: updateError } = await supabase
    .from("matches")
    .update({
      home_score: homeScore,
      away_score: awayScore,
      status: "completed",
    })
    .eq("id", matchId)
    .eq("league_id", leagueData.id)
    .select("id");

  if (updateError) {
    return {
      status: isPermanentDatabaseError(updateError.code) ? "rejected" : "failed",
      state: {
        values,
        fieldErrors: {},
        formError: mapUpdateErrorMessage(updateError.code, updateError.message, updateError.details),
        success: false,
        standingsWarning: null,
      },
    };
  }

  if (!updatedRows?.[0]) {
    return rejected({
      values,
      fieldErrors: {},
      formError: "No tienes permisos para capturar el resultado de este partido.",
      success: false,
      standingsWarning: null,
    });
  }

  const recalculateResult = await recalculateStandingsForSeason({
    supabase,
    leagueId: leagueData.id,
    seasonId: matchData.season_id,
  });

  await createAuditLog({
    supabase,
    actorId: userId,
    leagueId: leagueData.id,
    action: "match.result_updated",
    entityType: "match",
    entityId: matchId,
    metadata: {
      league_slug: leagueSlug,
      home_score: homeScore,
      away_score: awayScore,
    },
  });

  if (!recalculateResult.success) {
    await createAuditLog({
      supabase,
      actorId: userId,
      leagueId: leagueData.id,
      action: "standings.recalculate_failed",
      entityType: "season",
      entityId: matchData.season_id,
      metadata: { league_slug: leagueSlug, match_id: matchId, trigger: "match_result_update" },
    });
  } else {
    await createAuditLog({
      supabase,
      actorId: userId,
      leagueId: leagueData.id,
      action: "standings.recalculated_auto",
      entityType: "season",
      entityId: matchData.season_id,
      metadata: {
        league_slug: leagueSlug,
        match_id: matchId,
        trigger: "match_result_update",
      },
    });
  }

  return {
    status: "saved",
    seasonSlug: seasonData?.slug ?? null,
    standingsUpdated: recalculateResult.success,
  };
}
