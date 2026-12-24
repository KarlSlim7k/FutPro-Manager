import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { StatusBadge, type StatusBadgeVariant } from "@/components/ui/status-badge";
import { TextLink } from "@/components/ui/text-link";
import type { Season } from "@/types/database";
import { formatCalendarDay } from "@/lib/dates/format-panel-date";
import { SEASON_STATUS_LABELS } from "@/lib/labels/status-labels";

type SeasonCardData = Pick<Season, "name" | "slug" | "status" | "start_date" | "end_date">;

interface SeasonCardProps {
  leagueSlug: string;
  season: SeasonCardData;
}

const statusVariants: Record<Season["status"], StatusBadgeVariant> = {
  draft: "neutral",
  upcoming: "info",
  active: "success",
  completed: "neutral",
  archived: "warning",
};

function formatDate(date: string) {
  return formatCalendarDay(date, { dateStyle: "medium" });
}

export function SeasonCard({ leagueSlug, season }: SeasonCardProps) {
  return (
    <Card className="flex h-full flex-col justify-between">
      <div>
        <CardHeader>
          <CardTitle className="line-clamp-2 text-lg">{season.name}</CardTitle>
          <Eyebrow className="font-medium">/{season.slug}</Eyebrow>
        </CardHeader>
        <CardContent className="space-y-3">
          <StatusBadge variant={statusVariants[season.status]}>
            {SEASON_STATUS_LABELS[season.status]}
          </StatusBadge>
          <p className="text-sm text-gray-600">
            {formatDate(season.start_date)} - {formatDate(season.end_date)}
          </p>
        </CardContent>
      </div>

      <CardContent className="pt-2">
        <TextLink
          href={`/dashboard/leagues/${leagueSlug}/seasons/${season.slug}`}
          className="min-h-11 sm:min-h-0"
        >
          Ver detalle
        </TextLink>
      </CardContent>
    </Card>
  );
}
