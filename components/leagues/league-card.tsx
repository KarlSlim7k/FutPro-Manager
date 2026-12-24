import type { League } from "@/types/database";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { TextLink } from "@/components/ui/text-link";
import { formatInstant } from "@/lib/dates/format-panel-date";
import { LEAGUE_STATUS_LABELS } from "@/lib/labels/status-labels";
import { formatLeagueLocation } from "@/lib/leagues/format-location";

type LeagueCardData = Pick<
  League,
  "id" | "name" | "slug" | "region" | "city" | "state" | "country" | "status" | "is_public" | "created_at"
>;

interface LeagueCardProps {
  league: LeagueCardData;
}

function formatDate(date: string) {
  return formatInstant(date, { dateStyle: "medium" });
}

export function LeagueCard({ league }: LeagueCardProps) {
  return (
    <Card className="flex h-full flex-col justify-between">
      <div>
        <CardHeader>
          <CardTitle className="line-clamp-2 text-lg">{league.name}</CardTitle>
          <p className="break-all text-xs text-gray-500">/{league.slug}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-gray-600">{formatLeagueLocation(league) || "Sin ubicación"}</p>
          <div className="flex flex-wrap gap-2 text-xs">
            <StatusBadge variant="neutral">
              {LEAGUE_STATUS_LABELS[league.status]}
            </StatusBadge>
            <StatusBadge variant={league.is_public ? "success" : "info"}>
              {league.is_public ? "Pública" : "Privada"}
            </StatusBadge>
          </div>
          <p className="text-xs text-gray-500">Creada: {formatDate(league.created_at)}</p>
        </CardContent>
      </div>
      <CardContent className="pt-2">
        <TextLink
          href={`/dashboard/leagues/${league.slug}`}
          className="min-h-11 sm:min-h-0"
        >
          Ver detalle
        </TextLink>
      </CardContent>
    </Card>
  );
}
