import type { SupabaseClient } from "@supabase/supabase-js";
import type { SeasonStatus } from "@/types/database";

export interface PlanLimits {
  name: string;
  maxTeams: number; // -1 indicates unlimited
  maxActiveSeasons: number; // -1 indicates unlimited
  hasRealtime: boolean;
  hasDigitalQr: boolean;
  hasCustomDomain: boolean;
}

export const PLAN_LIMITS_CATALOG: Record<string, PlanLimits> = {
  gratis: {
    name: "Plan Lanzamiento",
    maxTeams: 20,
    maxActiveSeasons: 1,
    hasRealtime: true,
    hasDigitalQr: true,
    hasCustomDomain: false,
  },
  basico: {
    name: "Plan Básico",
    maxTeams: 24,
    maxActiveSeasons: 2,
    hasRealtime: true,
    hasDigitalQr: true,
    hasCustomDomain: false,
  },
  pro: {
    name: "Plan Pro",
    maxTeams: 100,
    maxActiveSeasons: 5,
    hasRealtime: true,
    hasDigitalQr: true,
    hasCustomDomain: true,
  },
  elite: {
    name: "Plan Élite",
    maxTeams: -1,
    maxActiveSeasons: -1,
    hasRealtime: true,
    hasDigitalQr: true,
    hasCustomDomain: true,
  },
};

export function getPlanLimits(planSlug?: string | null): PlanLimits {
  if (!planSlug) return PLAN_LIMITS_CATALOG.gratis;
  const normalized = planSlug.toLowerCase().trim();
  return PLAN_LIMITS_CATALOG[normalized] || PLAN_LIMITS_CATALOG.gratis;
}

export function isWithinLimit(currentCount: number, maxAllowed: number): boolean {
  if (maxAllowed === -1) return true; // Unlimited
  return currentCount < maxAllowed;
}

export interface PlanLimitCheck {
  allowed: boolean;
  currentCount: number;
  maxAllowed: number;
  planName: string;
  message?: string;
}

// Torneos que ocupan un lugar del plan. Los borradores cuentan: si no, se podrían crear sin límite.
const OPEN_SEASON_STATUSES: SeasonStatus[] = ["draft", "upcoming", "active"];

async function getLeaguePlanLimits(supabase: SupabaseClient, leagueId: string): Promise<PlanLimits> {
  const { data, error } = await supabase
    .from("league_subscriptions")
    .select("status, plan:subscription_plans(slug, name)")
    .eq("league_id", leagueId)
    .in("status", ["trialing", "active"])
    .maybeSingle();

  // Sin este corte, un fallo de lectura trataría a una liga de pago como gratuita.
  if (error) throw error;

  return getPlanLimits((data?.plan as { slug?: string } | null | undefined)?.slug);
}

/** `teamsToAdd` permite validar una importación completa antes de insertar. */
export async function verifyTeamCreationLimit(
  supabase: SupabaseClient,
  leagueId: string,
  teamsToAdd = 1
): Promise<PlanLimitCheck> {
  const limits = await getLeaguePlanLimits(supabase, leagueId);

  const { count, error } = await supabase
    .from("teams")
    .select("id", { count: "exact", head: true })
    .eq("league_id", leagueId)
    .neq("status", "archived");

  if (error) throw error;

  const currentCount = count ?? 0;
  const check = { currentCount, maxAllowed: limits.maxTeams, planName: limits.name };

  if (teamsToAdd <= 0 || isWithinLimit(currentCount + teamsToAdd - 1, limits.maxTeams)) {
    return { allowed: true, ...check };
  }

  const available = Math.max(limits.maxTeams - currentCount, 0);
  return {
    allowed: false,
    ...check,
    message:
      available > 0
        ? `El ${limits.name} permite ${limits.maxTeams} equipos y ya tienes ${currentCount}. Solo puedes agregar ${available} más.`
        : `Has alcanzado el límite de ${limits.maxTeams} equipos del ${limits.name}.`,
  };
}

export async function verifySeasonCreationLimit(
  supabase: SupabaseClient,
  leagueId: string
): Promise<PlanLimitCheck> {
  const limits = await getLeaguePlanLimits(supabase, leagueId);

  const { count, error } = await supabase
    .from("seasons")
    .select("id", { count: "exact", head: true })
    .eq("league_id", leagueId)
    .in("status", OPEN_SEASON_STATUSES);

  if (error) throw error;

  const currentCount = count ?? 0;
  const check = { currentCount, maxAllowed: limits.maxActiveSeasons, planName: limits.name };

  if (isWithinLimit(currentCount, limits.maxActiveSeasons)) return { allowed: true, ...check };

  return {
    allowed: false,
    ...check,
    message:
      limits.maxActiveSeasons === 1
        ? `El ${limits.name} incluye un torneo y ya lo tienes en uso.`
        : `Has alcanzado el límite de ${limits.maxActiveSeasons} torneos del ${limits.name}.`,
  };
}

/**
 * El plan se asigna por liga, así que sin este límite bastaría crear otra liga gratuita
 * para tener un segundo torneo. Las ligas con plan de pago no cuentan.
 */
export async function verifyLeagueCreationLimit(
  supabase: SupabaseClient,
  userId: string
): Promise<PlanLimitCheck> {
  const free = PLAN_LIMITS_CATALOG.gratis;
  const [profile, leagues] = await Promise.all([
    supabase.from("profiles").select("global_role").eq("id", userId).maybeSingle(),
    supabase.from("leagues").select("id").eq("created_by", userId).neq("status", "archived"),
  ]);

  if (profile.error) throw profile.error;
  if (leagues.error) throw leagues.error;

  const maxAllowed = 1;
  // El equipo de la plataforma da de alta ligas de clientes.
  if (profile.data?.global_role === "super_admin") {
    return { allowed: true, currentCount: 0, maxAllowed: -1, planName: free.name };
  }

  const plans = await Promise.all(
    (leagues.data ?? []).map((league) => getLeaguePlanLimits(supabase, league.id))
  );
  const currentCount = plans.filter((plan) => plan === free).length;
  const check = { currentCount, maxAllowed, planName: free.name };

  if (isWithinLimit(currentCount, maxAllowed)) return { allowed: true, ...check };

  return {
    allowed: false,
    ...check,
    message: `El ${free.name} incluye una liga con un torneo y ya la tienes en uso.`,
  };
}
