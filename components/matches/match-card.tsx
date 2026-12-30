import {
  formatMatchCardDate,
  MATCH_CARD_ACTION_CLASS,
  MATCH_CARD_ACTIONS_CLASS,
  MatchTitle,
} from "@/components/matches/match-card-parts";
import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { Card } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";
import type { MatchStatus } from "@/types/database";

type MatchCardProps = {
  matchId: string;
  leagueSlug: string;
  homeTeamName: string;
  awayTeamName: string;
  venueName: string | null;
  scheduledAt: string | null;
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
  roundName: string | null;
  refereeName?: string | null;
  isAssignedReferee?: boolean;
  canEdit?: boolean;
  canUpdateResult?: boolean;
  canManageEvents?: boolean;
};

export function MatchCard({
  matchId,
  leagueSlug,
  homeTeamName,
  awayTeamName,
  venueName,
  scheduledAt,
  status,
  homeScore,
  awayScore,
  roundName,
  refereeName,
  isAssignedReferee = false,
  canEdit = true,
  canUpdateResult = true,
  canManageEvents = true,
}: MatchCardProps) {
  const href = `/dashboard/leagues/${leagueSlug}/matches/${matchId}`;
  const isCancelled = status === "cancelled";
  // Lo que falta solo se señala en los programados: ahí todavía hay algo que hacer.
  const isScheduled = status === "scheduled";
  const logistics = [
    venueName || (isScheduled ? "Sin sede asignada" : null),
    refereeName ? `Árbitro: ${refereeName}` : isScheduled ? "Sin árbitro" : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const unavailable = !isCancelled
    ? null
    : canUpdateResult && canManageEvents
      ? "Resultado y eventos no disponibles"
      : canUpdateResult
        ? "Resultado no disponible"
        : canManageEvents
          ? "Eventos no disponibles"
          : null;

  return (
    <Card className="flex flex-col gap-1 pb-2 sm:pb-2">
      {/* Las insignias flotan para que un nombre largo use todo el ancho debajo de ellas. */}
      <div className="flow-root">
        <div className="float-right ml-2 flex flex-col items-end gap-1">
          <MatchStatusBadge status={status} />
          {isAssignedReferee ? (
            <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
              Mi partido asignado
            </span>
          ) : null}
        </div>
        <MatchTitle
          homeTeamName={homeTeamName}
          awayTeamName={awayTeamName}
          status={status}
          homeScore={homeScore}
          awayScore={awayScore}
        />
      </div>

      <p className="text-sm tabular-nums text-gray-600">
        {roundName ? `${roundName} · ` : ""}
        {formatMatchCardDate(scheduledAt)}
      </p>
      {logistics ? <p className="break-words text-sm text-gray-600">{logistics}</p> : null}
      {unavailable ? <p className="text-sm text-gray-600">{unavailable}</p> : null}

      <div className={MATCH_CARD_ACTIONS_CLASS}>
        <TextLink href={href} className={MATCH_CARD_ACTION_CLASS}>
          Detalle
        </TextLink>
        {canEdit ? (
          <TextLink href={`${href}/edit`} className={MATCH_CARD_ACTION_CLASS}>
            Editar
          </TextLink>
        ) : null}
        {!isCancelled && canUpdateResult ? (
          <TextLink href={`${href}/result`} className={MATCH_CARD_ACTION_CLASS}>
            Resultado
          </TextLink>
        ) : null}
        {!isCancelled && canManageEvents ? (
          <TextLink href={`${href}/events`} className={MATCH_CARD_ACTION_CLASS}>
            Eventos
          </TextLink>
        ) : null}
        <TextLink href={`${href}/cedula`} className={MATCH_CARD_ACTION_CLASS}>
          Cédula
        </TextLink>
      </div>
    </Card>
  );
}
