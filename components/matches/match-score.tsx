import { isMatchScoreVisible } from "@/lib/labels/status-labels";
import { cn } from "@/lib/utils";
import type { MatchStatus } from "@/types/database";

export function formatScore(homeScore: number | null, awayScore: number | null): string {
  if (homeScore === null || awayScore === null) return "No disponible";
  return `${homeScore} – ${awayScore}`;
}

interface MatchScoreProps {
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
  className?: string;
}

/** Marcador del dashboard: cifra clave solo cuando el partido ya tiene marcador real. */
export function MatchScore({ status, homeScore, awayScore, className }: MatchScoreProps) {
  if (!isMatchScoreVisible(status)) {
    return <span className="text-sm text-gray-600">Sin resultado</span>;
  }

  if (homeScore === null || awayScore === null) {
    return <span className="text-sm text-gray-600">Marcador no disponible</span>;
  }

  return (
    <span
      className={cn(
        "whitespace-nowrap font-display text-2xl font-semibold tabular-nums text-gray-900",
        className
      )}
    >
      {formatScore(homeScore, awayScore)}
    </span>
  );
}
