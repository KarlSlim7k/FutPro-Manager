import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";
import { ToolbarActions } from "@/components/ui/toolbar-actions";
import type { MatchStatus } from "@/types/database";
import { formatInstant } from "@/lib/dates/format-panel-date";

type MatchCardProps = {
  matchId: string;
  leagueSlug: string;
  homeTeamName: string;
  awayTeamName: string;
  venueName: string | null;
  scheduledAt: string;
  status: MatchStatus;
  homeScore: number;
  awayScore: number;
  roundName: string | null;
  refereeName?: string | null;
  isAssignedReferee?: boolean;
  canEdit?: boolean;
  canUpdateResult?: boolean;
  canManageEvents?: boolean;
};

function formatDateTime(date: string) {
  return formatInstant(date, { dateStyle: "full", timeStyle: "short" });
}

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
  return (
    <Card className="transition hover:shadow-sm">
      <CardHeader className="space-y-3 pb-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <CardTitle className="text-lg">
            {homeTeamName} vs {awayTeamName}
          </CardTitle>
          <div className="flex flex-wrap items-center gap-1.5">
            {isAssignedReferee ? (
              <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
                Mi partido asignado
              </span>
            ) : null}
            <MatchStatusBadge status={status} />
          </div>
        </div>
        <p className="text-sm text-gray-600">{roundName || "Jornada no definida"}</p>
      </CardHeader>

      <CardContent className="space-y-2 text-sm text-gray-700">
        <p>
          <span className="font-medium text-gray-900">Fecha y hora:</span> {formatDateTime(scheduledAt)}
        </p>
        <p>
          <span className="font-medium text-gray-900">Sede:</span> {venueName || "Sin sede asignada"}
        </p>
        <p>
          <span className="font-medium text-gray-900">Arbitro:</span> {refereeName || "Sin arbitro"}
        </p>
        <p>
          <span className="font-medium text-gray-900">Marcador actual:</span> {homeScore} - {awayScore}
        </p>

        <ToolbarActions className="pt-1">
          <TextLink href={`/dashboard/leagues/${leagueSlug}/matches/${matchId}`}>
            Ver detalle
          </TextLink>
          {canEdit ? (
            <TextLink href={`/dashboard/leagues/${leagueSlug}/matches/${matchId}/edit`}>Editar</TextLink>
          ) : null}
          {status === "cancelled" ? (
            canUpdateResult ? (
              <span className="inline-flex items-center text-sm font-medium text-gray-500">
                Resultado no disponible
              </span>
            ) : null
          ) : canUpdateResult ? (
            <TextLink href={`/dashboard/leagues/${leagueSlug}/matches/${matchId}/result`}>Resultado</TextLink>
          ) : null}
          {status === "cancelled" ? (
            canManageEvents ? (
              <span className="inline-flex items-center text-sm font-medium text-gray-500">
                Eventos no disponibles
              </span>
            ) : null
          ) : canManageEvents ? (
            <TextLink href={`/dashboard/leagues/${leagueSlug}/matches/${matchId}/events`}>Eventos</TextLink>
          ) : null}
          <TextLink href={`/dashboard/leagues/${leagueSlug}/matches/${matchId}/cedula`}>
            Cédula
          </TextLink>
        </ToolbarActions>
      </CardContent>
    </Card>
  );
}
