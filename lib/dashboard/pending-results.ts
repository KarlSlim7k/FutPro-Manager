/**
 * Partidos sin resultado: siguen como programados aunque su fecha ya pasó.
 */

/** Margen desde la hora de inicio para dar tiempo a que el partido se juegue. */
export const OVERDUE_MARGIN_HOURS = 3;

/** Un partido programado antes de este instante ya debería tener resultado. */
export function overdueCutoffIso(now: Date): string {
  return new Date(now.getTime() - OVERDUE_MARGIN_HOURS * 60 * 60 * 1000).toISOString();
}

export function isOverdue(scheduledAt: string | null, now: Date): boolean {
  if (!scheduledAt) return false;
  return new Date(scheduledAt).getTime() < new Date(overdueCutoffIso(now)).getTime();
}

export type PendingResultsScope =
  | { kind: "all" }
  | { kind: "referee" }
  | { kind: "referee-or-leagues"; filter: string };

/**
 * De qué partidos puede capturar el resultado cada usuario: super admin, todos;
 * administrador de liga, los de sus ligas; árbitro, los que tiene asignados.
 * Es un filtro de pantalla: la autoridad son las acciones de servidor y RLS.
 */
export function pendingResultsScope({
  isSuperAdmin,
  userId,
  adminLeagueIds,
}: {
  isSuperAdmin: boolean;
  userId: string;
  adminLeagueIds: string[];
}): PendingResultsScope {
  if (isSuperAdmin) return { kind: "all" };
  if (adminLeagueIds.length === 0) return { kind: "referee" };
  return {
    kind: "referee-or-leagues",
    filter: `referee_id.eq.${userId},league_id.in.(${adminLeagueIds.join(",")})`,
  };
}
