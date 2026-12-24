import { isOverdue } from "@/lib/dashboard/pending-results";

export const ASSIGNED_MATCHES_LIMIT = 6;

/**
 * Primero los que vienen, del más cercano al más lejano; se completa con los
 * pasados más recientes. Un partido que empezó hace menos de 3 horas todavía
 * cuenta como actual, para que el árbitro no lo pierda mientras lo dirige.
 */
export function selectAssignedMatches<T extends { scheduled_at: string }>(
  rows: T[],
  now: Date,
  limit = ASSIGNED_MATCHES_LIMIT
): T[] {
  const time = (row: T) => new Date(row.scheduled_at).getTime();
  const current = rows
    .filter((row) => !isOverdue(row.scheduled_at, now))
    .sort((a, b) => time(a) - time(b));
  const past = rows
    .filter((row) => isOverdue(row.scheduled_at, now))
    .sort((a, b) => time(b) - time(a));
  return [...current, ...past].slice(0, limit);
}
