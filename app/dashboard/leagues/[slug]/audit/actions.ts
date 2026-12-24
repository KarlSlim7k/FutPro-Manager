"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import { formatCount } from "@/lib/labels/plural";

export type PurgeAuditState = {
  success: boolean;
  message: string | null;
  deletedCount?: number;
};

const ALLOWED_DAYS = [90, 180, 365] as const;

export async function purgeAuditLogsAction(
  leagueSlug: string,
  _prevState: PurgeAuditState,
  formData: FormData
): Promise<PurgeAuditState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const days = Number(String(formData.get("days") ?? ""));
  if (!ALLOWED_DAYS.includes(days as (typeof ALLOWED_DAYS)[number])) {
    return { success: false, message: "Elige una antigüedad válida: 90, 180 o 365 días." };
  }

  const { data: league } = await supabase.from("leagues").select("id").eq("slug", leagueSlug).maybeSingle();
  if (!league) {
    return { success: false, message: "Liga no encontrada." };
  }

  const permissions = await getLeaguePermissions({ supabase, userId: user.id, leagueId: league.id });
  if (!permissions.canManageLeague) {
    return { success: false, message: "No tienes permisos para borrar registros de la auditoría." };
  }

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);

  const { data: deleted, error: deleteError } = await supabase
    .from("audit_logs")
    .delete()
    .eq("league_id", league.id)
    .lt("created_at", cutoff.toISOString())
    .select("id");

  if (deleteError) {
    console.error("[league-audit] purga", { code: deleteError.code, message: deleteError.message });
    return { success: false, message: "No se pudieron borrar los registros. Intenta nuevamente." };
  }

  const deletedCount = deleted?.length ?? 0;

  // Registrar la purga (best-effort; este registro queda como el más reciente)
  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    league_id: league.id,
    action: "audit.purged",
    entity_type: "league",
    entity_id: league.id,
    metadata: { days, deleted_count: deletedCount, league_slug: leagueSlug },
  });

  revalidatePath(`/dashboard/leagues/${leagueSlug}/audit`);
  return {
    success: true,
    message:
      deletedCount === 0
        ? `No había registros anteriores a ${days} días.`
        : `${deletedCount === 1 ? "Se eliminó" : "Se eliminaron"} ${formatCount(deletedCount, "registro", "registros")} con más de ${days} días.`,
    deletedCount,
  };
}
