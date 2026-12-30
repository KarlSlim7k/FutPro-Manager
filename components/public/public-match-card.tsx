import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { TeamCrest } from "@/components/public/team-crest";
import { isMatchScoreVisible } from "@/lib/labels/status-labels";
import { formatMatchDateTime } from "@/lib/dates/format-match-date";
import { cn } from "@/lib/utils";
import type { MatchStatus } from "@/types/database";

type PublicMatchCardProps = {
  homeTeamName: string;
  awayTeamName: string;
  venueName: string | null;
  scheduledAt: string | null;
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
  roundName: string | null;
  detailHref?: string;
  homeTeamLogo?: string | null;
  awayTeamLogo?: string | null;
  /** Muestra la jornada en la fila. Apágalo cuando la lista ya la agrupa por jornada. */
  showRound?: boolean;
  className?: string;
};

// Solo estos estados necesitan insignia: un partido terminado ya lo dice el
// marcador y uno programado lo dice la fecha.
const BADGE_STATUSES: MatchStatus[] = ["in_progress", "postponed", "cancelled"];

/**
 * Contenedor de filas de partido: una sola tarjeta con filetes entre filas.
 * Úsalo con <PublicMatchCard>, que se dibuja como <li>.
 */
export function PublicMatchList({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      className={cn(
        "divide-y divide-pub-line rounded-xl border border-pub-line bg-pub-card",
        className
      )}
      {...props}
    />
  );
}

/**
 * Fila de partido. Se adapta al ancho de su contenedor: en columnas angostas
 * apila equipos y datos; desde 576 px pone fecha, equipos y marcador en una línea.
 */
export function PublicMatchCard({
  homeTeamName,
  awayTeamName,
  venueName,
  scheduledAt,
  status,
  homeScore,
  awayScore,
  roundName,
  detailHref,
  homeTeamLogo,
  awayTeamLogo,
  showRound = true,
  className,
}: PublicMatchCardProps) {
  const scoreVisible = isMatchScoreVisible(status);
  const hasNumericScore = homeScore !== null && awayScore !== null;
  const showBadge = BADGE_STATUSES.includes(status);

  const content = (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 @xl:grid-cols-[12rem_minmax(0,1fr)_auto_minmax(0,1fr)_1.5rem] @xl:gap-y-0">
      {/* Datos del partido: debajo en columnas angostas, a la izquierda en las anchas. */}
      <div className="col-span-2 row-start-2 min-w-0 text-xs leading-5 text-pub-soft @xl:col-span-1 @xl:col-start-1 @xl:row-start-1 @xl:space-y-0.5">
        {showBadge ? (
          <span className="mr-2 inline-flex align-middle @xl:mb-1 @xl:mr-0 @xl:flex">
            <MatchStatusBadge tone="inverse" status={status} />
          </span>
        ) : null}
        {showRound && roundName ? (
          <span className="font-medium text-pub-ink @xl:block">
            {roundName}
            <span aria-hidden="true" className="font-normal text-pub-muted @xl:hidden">
              {" · "}
            </span>
          </span>
        ) : null}
        <span className="whitespace-nowrap @xl:block">{formatMatchDateTime(scheduledAt)}</span>
        {venueName ? (
          <span className="text-pub-muted @xl:block @xl:truncate">
            <span aria-hidden="true" className="@xl:hidden">
              {" · "}
            </span>
            {venueName}
          </span>
        ) : null}
      </div>

      <div className="col-start-1 row-start-1 flex min-w-0 items-center justify-end gap-2 text-right @xl:col-start-2">
        <span className="min-w-0 break-words text-sm font-medium text-pub-ink">{homeTeamName}</span>
        {homeTeamLogo ? <TeamCrest name={homeTeamName} logoUrl={homeTeamLogo} size="sm" /> : null}
      </div>

      <div className="col-start-2 row-start-1 min-w-14 text-center @xl:col-start-3">
        {scoreVisible ? (
          hasNumericScore ? (
            <span className="font-display text-xl font-semibold tabular-nums text-pub-ink">
              {homeScore} – {awayScore}
            </span>
          ) : (
            <span className="text-xs text-pub-muted" title="Marcador no disponible">
              No disponible
            </span>
          )
        ) : (
          <span className="text-sm text-pub-muted">vs</span>
        )}
      </div>

      <div className="col-start-3 row-start-1 flex min-w-0 items-center gap-2 @xl:col-start-4">
        {awayTeamLogo ? <TeamCrest name={awayTeamName} logoUrl={awayTeamLogo} size="sm" /> : null}
        <span className="min-w-0 break-words text-sm font-medium text-pub-ink">{awayTeamName}</span>
      </div>

      {detailHref ? (
        <span className="col-start-3 row-start-2 flex items-center justify-self-end text-pub-soft transition-colors duration-150 group-hover:text-pub-ink @xl:col-start-5 @xl:row-start-1">
          <span className="inline-flex items-center gap-1 text-xs">
            <span className="@xl:sr-only">Ver cédula</span>
            <ArrowRight className="h-4 w-4 @xl:hidden" strokeWidth={1.5} aria-hidden />
            <ChevronRight className="hidden h-5 w-5 @xl:block" strokeWidth={1.5} aria-hidden />
          </span>
        </span>
      ) : null}
    </div>
  );

  return (
    <li className={cn("@container first:rounded-t-[11px] last:rounded-b-[11px]", className)}>
      {detailHref ? (
        <Link
          href={detailHref}
          className="pub-focus group block min-h-11 rounded-[inherit] px-4 py-3 transition-colors duration-150 hover:bg-pub-line"
        >
          {content}
        </Link>
      ) : (
        <div className="block rounded-[inherit] px-4 py-3">{content}</div>
      )}
    </li>
  );
}
