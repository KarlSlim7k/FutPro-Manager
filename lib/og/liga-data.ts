/**
 * Consultas de las tarjetas sociales de liga. Todas parten de una liga pública
 * activa y filtran por su `league_id`; un error de la base se lanza para que la
 * tarjeta caiga al respaldo en vez de afirmar que no hay datos.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SeasonStatus, Standing, Team } from "@/types/database";
import { pickSeason, sortStandings, type OgMatch } from "./liga-format";

export interface OgLeague {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  city: string | null;
  state: string | null;
  region: string | null;
  country: string | null;
}

export interface OgSeason {
  id: string;
  name: string;
  status: SeasonStatus;
}

export type OgTeam = Pick<
  Team,
  "id" | "name" | "slug" | "logo_url" | "status" | "primary_color"
>;

export type OgStanding = Pick<
  Standing,
  "team_id" | "played" | "points" | "goal_difference" | "goals_for"
> & { teamName: string; team: OgTeam | null };

export function unwrap<T>(result: { data: unknown; error: unknown }): T {
  if (result.error) throw result.error;
  return result.data as T;
}

/** Mismo filtro de visibilidad que `getPublicLeagueBySlug`. */
export async function getOgLeague(
  supabase: SupabaseClient,
  slug: string
): Promise<OgLeague | null> {
  return unwrap<OgLeague | null>(
    await supabase
      .from("leagues")
      .select("id, name, slug, logo_url, city, state, region, country")
      .eq("slug", slug)
      .eq("is_public", true)
      .eq("status", "active")
      .maybeSingle()
  );
}

export async function getOgSeason(
  supabase: SupabaseClient,
  leagueId: string
): Promise<OgSeason | null> {
  const seasons = unwrap<OgSeason[]>(
    await supabase
      .from("seasons")
      .select("id, name, status")
      .eq("league_id", leagueId)
      .order("start_date", { ascending: false })
  );
  return pickSeason(seasons);
}

export async function getOgTeams(
  supabase: SupabaseClient,
  leagueId: string
): Promise<OgTeam[]> {
  return unwrap<OgTeam[]>(
    await supabase
      .from("teams")
      .select("id, name, slug, logo_url, status, primary_color")
      .eq("league_id", leagueId)
      .order("name", { ascending: true })
  );
}

export async function getOgStandings(
  supabase: SupabaseClient,
  leagueId: string,
  seasonId: string,
  teams: OgTeam[]
): Promise<OgStanding[]> {
  const rows = unwrap<Omit<OgStanding, "teamName" | "team">[]>(
    await supabase
      .from("standings")
      .select("team_id, played, points, goal_difference, goals_for")
      .eq("league_id", leagueId)
      .eq("season_id", seasonId)
  );
  const byId = new Map(teams.map((team) => [team.id, team]));
  return sortStandings(
    rows.map((row) => {
      const team = byId.get(row.team_id) ?? null;
      return { ...row, team, teamName: team?.name ?? "Equipo" };
    })
  );
}

export async function getOgMatches(
  supabase: SupabaseClient,
  leagueId: string,
  seasonId: string
): Promise<OgMatch[]> {
  return unwrap<OgMatch[]>(
    await supabase
      .from("matches")
      .select(
        "id, status, scheduled_at, round_name, home_team_id, away_team_id, home_score, away_score"
      )
      .eq("league_id", leagueId)
      .eq("season_id", seasonId)
  );
}
