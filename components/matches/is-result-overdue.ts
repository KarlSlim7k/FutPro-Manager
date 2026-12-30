import { isOverdue } from "@/lib/dashboard/pending-results";
import type { MatchStatus } from "@/types/database";

/** Partido aún "Programado" cuya hora pasó hace más de 3 horas. */
export function isResultOverdue(
  status: MatchStatus,
  scheduledAt: string | null,
  now: Date = new Date()
): boolean {
  return status === "scheduled" && isOverdue(scheduledAt, now);
}
