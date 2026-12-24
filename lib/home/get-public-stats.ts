import type { SupabaseClient } from "@supabase/supabase-js";
import type { HomeStats } from "./get-home-data";

export async function getPublicStats(supabase: SupabaseClient): Promise<Omit<HomeStats, "leagueNames">> {
  const { data, error } = await supabase.rpc("home_public_stats");
  if (!error && data) return data;
  // Keep the public home working while the aggregate migration is pending.
  if (error && error.code !== "PGRST202" && error.code !== "42883") throw error;

  const [leagues, teams, matches] = await Promise.all([
    supabase.from("leagues").select("id", { count: "exact", head: true })
      .eq("is_public", true).eq("status", "active"),
    supabase.from("teams").select("id, leagues!inner(id)", { count: "exact", head: true })
      .eq("leagues.is_public", true).eq("leagues.status", "active").neq("status", "archived"),
    supabase.from("matches").select("id, leagues!inner(id)", { count: "exact", head: true })
      .eq("leagues.is_public", true).eq("leagues.status", "active").eq("status", "completed"),
  ]);
  for (const result of [leagues, teams, matches]) {
    if (result.error) throw result.error;
    if (result.count === null) throw new Error("Missing public count");
  }
  return { leagues: leagues.count!, teams: teams.count!, finishedMatches: matches.count! };
}
