import { formatScore } from "@/components/matches/match-score";
import { CardTitle } from "@/components/ui/card";
import { MATCH_TIME_ZONE } from "@/lib/dates/format-match-date";
import { isMatchScoreVisible } from "@/lib/labels/status-labels";
import type { MatchStatus } from "@/types/database";

/*
 * Fila de acciones de una tarjeta de partido: un solo renglón a 375, 1280 y 1366 px,
 * incluso con los cinco enlaces. A 1280 px la tarjeta deja unos 260 px: en escritorio
 * se junta el espacio y, si la fila mide menos de 18rem, la letra baja a 13 px.
 */
export const MATCH_CARD_ACTIONS_CLASS = "@container/acciones flex flex-wrap items-center gap-x-2 lg:gap-x-1";
export const MATCH_CARD_ACTION_CLASS =
  "min-h-11 min-w-11 justify-center whitespace-nowrap md:min-w-0 @max-[18rem]/acciones:text-[13px]";

const dayFormatter = new Intl.DateTimeFormat("es-MX", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: MATCH_TIME_ZONE,
});

const timeFormatter = new Intl.DateTimeFormat("es-MX", {
  timeStyle: "short",
  timeZone: MATCH_TIME_ZONE,
});

/** "dom 4 oct 2026, 10:26 p.m." en la zona de la liga. */
export function formatMatchCardDate(value: string | null): string {
  if (!value) return "Fecha y hora no disponibles";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha y hora no disponibles";
  const parts = Object.fromEntries(
    dayFormatter.formatToParts(date).map((part) => [part.type, part.value.replace(/\.$/, "")])
  );
  return `${parts.weekday} ${parts.day} ${parts.month} ${parts.year}, ${timeFormatter.format(date)}`;
}

interface MatchTitleProps {
  homeTeamName: string;
  awayTeamName: string;
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
}

/** "Halcones 2 – 0 Lobos", o "Halcones vs Lobos" cuando aún no hay marcador. */
export function MatchTitle({
  homeTeamName,
  awayTeamName,
  status,
  homeScore,
  awayScore,
}: MatchTitleProps) {
  const hasScore = isMatchScoreVisible(status) && homeScore !== null && awayScore !== null;

  return (
    <CardTitle className="min-w-0">
      <span className="sr-only">
        {hasScore
          ? `${homeTeamName} ${homeScore}, ${awayTeamName} ${awayScore}`
          : `${homeTeamName} contra ${awayTeamName}, sin resultado`}
      </span>
      <span aria-hidden>
        {homeTeamName}{" "}
        {hasScore ? (
          <span className="whitespace-nowrap font-display text-2xl font-semibold tabular-nums">
            {formatScore(homeScore, awayScore)}
          </span>
        ) : (
          <span className="font-normal text-gray-600">vs</span>
        )}{" "}
        {awayTeamName}
      </span>
    </CardTitle>
  );
}
