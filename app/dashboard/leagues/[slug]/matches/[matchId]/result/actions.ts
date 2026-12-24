"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { saveMatchResult, type UpdateMatchResultActionState } from "@/lib/matches/save-match-result";
import { createClient } from "@/lib/supabase/server";

export async function updateMatchResultAction(
  leagueSlug: string,
  matchId: string,
  _prevState: UpdateMatchResultActionState,
  formData: FormData
): Promise<UpdateMatchResultActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const values = {
    home_score: String(formData.get("home_score") ?? "").trim(),
    away_score: String(formData.get("away_score") ?? "").trim(),
  };

  const result = await saveMatchResult({
    supabase,
    userId: user.id,
    leagueSlug,
    matchId,
    values,
  });

  if (result.status !== "saved") {
    return result.state;
  }

  revalidatePath(`/dashboard/leagues/${leagueSlug}/matches`);
  revalidatePath(`/dashboard/leagues/${leagueSlug}/matches/${matchId}`);
  revalidatePath(`/dashboard/leagues/${leagueSlug}/standings`);
  revalidatePath(`/dashboard/leagues/${leagueSlug}`);
  if (result.seasonSlug) {
    revalidatePath(`/dashboard/leagues/${leagueSlug}/seasons/${result.seasonSlug}`);
    revalidatePath(`/dashboard/leagues/${leagueSlug}/seasons/${result.seasonSlug}/standings`);
  }
  revalidatePath("/dashboard");

  if (!result.standingsUpdated) {
    return {
      values,
      fieldErrors: {},
      formError: null,
      success: true,
      standingsWarning:
        "Resultado guardado correctamente, pero no se pudo actualizar la tabla de posiciones automáticamente. Puedes recalcularla manualmente desde la temporada.",
    };
  }

  redirect(`/dashboard/leagues/${leagueSlug}/matches/${matchId}`);
}
