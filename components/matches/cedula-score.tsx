import { formatScore } from "@/components/matches/match-score";
import { isMatchScoreVisible } from "@/lib/labels/status-labels";
import type { MatchStatus } from "@/types/database";

interface CedulaScoreProps {
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
  homePenaltyScore?: number | null;
  awayPenaltyScore?: number | null;
}

/**
 * Marcador de la cédula. Sin marcador real deja dos espacios para anotarlo a
 * mano: un 0 – 0 impreso se leería como resultado oficial.
 */
export function CedulaScore({
  status,
  homeScore,
  awayScore,
  homePenaltyScore,
  awayPenaltyScore,
}: CedulaScoreProps) {
  if (!isMatchScoreVisible(status) || homeScore === null || awayScore === null) {
    return (
      <div className="flex items-end justify-center gap-2">
        <span className="sr-only">Sin resultado</span>
        <span aria-hidden className="h-10 w-14 border-b-2 border-gray-800" />
        <span aria-hidden className="flex h-10 items-center font-display text-2xl text-gray-900">
          –
        </span>
        <span aria-hidden className="h-10 w-14 border-b-2 border-gray-800" />
      </div>
    );
  }

  return (
    <>
      <div className="whitespace-nowrap font-display text-2xl sm:text-4xl font-semibold tabular-nums text-gray-900">
        {formatScore(homeScore, awayScore)}
      </div>
      {homePenaltyScore !== null && homePenaltyScore !== undefined && (
        <span className="text-xs font-medium tabular-nums text-gray-600 block">
          ({homePenaltyScore} – {awayPenaltyScore} penales)
        </span>
      )}
    </>
  );
}
