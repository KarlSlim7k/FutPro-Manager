import { Eyebrow } from "@/components/ui/eyebrow";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge, type StatusBadgeVariant } from "@/components/ui/status-badge";
import { TextLink } from "@/components/ui/text-link";
import { formatScore, MatchScore } from "@/components/matches/match-score";
import { MATCH_STATUS_LABELS, isMatchScoreVisible } from "@/lib/labels/status-labels";
import type { MatchStatus } from "@/types/database";
import { formatInstant } from "@/lib/dates/format-panel-date";

type MatchSummaryProps = {
  leagueSlug: string;
  seasonId: string;
  seasonName: string;
  seasonSlug: string;
  homeTeamId: string;
  homeTeamName: string;
  homeTeamSlug: string;
  awayTeamId: string;
  awayTeamName: string;
  awayTeamSlug: string;
  venueId: string | null;
  venueName: string | null;
  scheduledAt: string | null;
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
  roundName: string | null;
  createdAt: string;
};

function formatDateTime(date: string | null) {
  if (!date) return "Fecha y hora no disponibles";
  return formatInstant(date, { dateStyle: "full", timeStyle: "short" });
}

type BadgeStyle = {
  variant: StatusBadgeVariant;
  className?: string;
};

export function MatchSummary({
  leagueSlug,
  seasonId,
  seasonName,
  seasonSlug,
  homeTeamId,
  homeTeamName,
  homeTeamSlug,
  awayTeamId,
  awayTeamName,
  awayTeamSlug,
  venueId,
  venueName,
  scheduledAt,
  status,
  homeScore,
  awayScore,
  roundName,
  createdAt,
}: MatchSummaryProps) {
  void seasonId;
  void homeTeamId;
  void awayTeamId;

  const statusStyles: Record<MatchStatus, BadgeStyle> = {
    completed: { variant: "success" },
    in_progress: { variant: "info" },
    cancelled: { variant: "danger" },
    postponed: { variant: "warning" },
    scheduled: { variant: "neutral", className: "text-gray-800" },
  };
  const statusStyle = statusStyles[status];

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg">
            {homeTeamName}{" "}
            {isMatchScoreVisible(status) ? (
              <span className="whitespace-nowrap font-display tabular-nums">
                {formatScore(homeScore, awayScore)}
              </span>
            ) : (
              <span className="font-normal text-gray-600">vs</span>
            )}{" "}
            {awayTeamName}
          </CardTitle>
          <StatusBadge
            variant={statusStyle.variant}
            className={`self-start px-3 py-1 sm:self-auto ${statusStyle.className ?? ""}`}
          >
            {MATCH_STATUS_LABELS[status]}
          </StatusBadge>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <div>
          <Eyebrow>Temporada</Eyebrow>
          <p className="mt-1 text-sm text-gray-900">
            <TextLink
              href={`/dashboard/leagues/${leagueSlug}/seasons/${seasonSlug}`}
            >
              {seasonName}
            </TextLink>
          </p>
        </div>
        <div>
          <Eyebrow>Jornada</Eyebrow>
          <p className="mt-1 text-sm text-gray-900">{roundName ?? "No definida"}</p>
        </div>
        <div>
          <Eyebrow>Equipo local</Eyebrow>
          <p className="mt-1 text-sm text-gray-900">
            <TextLink
              href={`/dashboard/leagues/${leagueSlug}/teams/${homeTeamSlug}`}
            >
              {homeTeamName}
            </TextLink>
          </p>
        </div>
        <div>
          <Eyebrow>Equipo visitante</Eyebrow>
          <p className="mt-1 text-sm text-gray-900">
            <TextLink
              href={`/dashboard/leagues/${leagueSlug}/teams/${awayTeamSlug}`}
            >
              {awayTeamName}
            </TextLink>
          </p>
        </div>
        <div>
          <Eyebrow>Fecha y hora</Eyebrow>
          <p className="mt-1 text-sm tabular-nums text-gray-900">{formatDateTime(scheduledAt)}</p>
        </div>
        <div>
          <Eyebrow>Sede</Eyebrow>
          <p className="mt-1 text-sm text-gray-900">
            {venueId && venueName ? (
              <TextLink
                href={`/dashboard/leagues/${leagueSlug}/venues/${venueId}`}
              >
                {venueName}
              </TextLink>
            ) : (
              "No definida"
            )}
          </p>
        </div>
        <div>
          <Eyebrow>Marcador</Eyebrow>
          <p className="mt-1">
            <MatchScore status={status} homeScore={homeScore} awayScore={awayScore} />
          </p>
        </div>
        <div>
          <Eyebrow>Fecha de creación</Eyebrow>
          <p className="mt-1 text-sm tabular-nums text-gray-900">{formatDateTime(createdAt)}</p>
        </div>
      </CardContent>
    </Card>
  );
}
