import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExternalTextLink } from "@/components/ui/external-text-link";
import { StatusBadge, type StatusBadgeVariant } from "@/components/ui/status-badge";
import { TextLink } from "@/components/ui/text-link";
import { ToolbarActions } from "@/components/ui/toolbar-actions";
import type { DominantFoot, Player, PlayerStatus } from "@/types/database";
import { formatCalendarDay } from "@/lib/dates/format-panel-date";
import { PLAYER_STATUS_LABELS } from "@/lib/labels/status-labels";

type PlayerCardData = Pick<
  Player,
  "id" | "full_name" | "status" | "birth_date" | "photo_url" | "preferred_position" | "dominant_foot"
>;

interface PlayerCardProps {
  leagueSlug: string;
  player: PlayerCardData;
  canEdit?: boolean;
}

const statusVariants: Record<PlayerStatus, StatusBadgeVariant> = {
  active: "success",
  inactive: "neutral",
  injured: "danger",
  suspended: "warning",
  retired: "neutral",
};

const dominantFootLabels: Record<DominantFoot, string> = {
  left: "Izquierdo",
  right: "Derecho",
  both: "Ambos",
};

export function PlayerCard({ leagueSlug, player, canEdit = true }: PlayerCardProps) {
  return (
    <Card className="flex h-full flex-col justify-between">
      <div>
        <CardHeader className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <CardTitle className="min-w-0 line-clamp-2 text-lg">{player.full_name}</CardTitle>
            <StatusBadge variant={statusVariants[player.status]}>
              {PLAYER_STATUS_LABELS[player.status]}
            </StatusBadge>
          </div>
        </CardHeader>

        <CardContent className="space-y-2">
          {player.birth_date ? (
            <p className="text-sm text-gray-600">
              Nacimiento: {formatCalendarDay(player.birth_date, { dateStyle: "medium" })}
            </p>
          ) : null}
          {player.preferred_position ? (
            <p className="text-sm text-gray-600">Posición: {player.preferred_position}</p>
          ) : null}
          {player.dominant_foot ? (
            <p className="text-sm text-gray-600">
              Perfil dominante: {dominantFootLabels[player.dominant_foot]}
            </p>
          ) : null}
          {player.photo_url ? (
            <ExternalTextLink
              href={player.photo_url}
              className="inline-flex min-h-11 items-center text-sm font-medium sm:min-h-0"
              aria-label={`Abrir foto de ${player.full_name} en una nueva pestaña`}
            >
              Ver foto
            </ExternalTextLink>
          ) : null}
        </CardContent>
      </div>

      <CardContent className="pt-2">
        <ToolbarActions className="flex-row flex-wrap items-center gap-x-4 gap-y-0">
          <TextLink
            href={`/dashboard/leagues/${leagueSlug}/players/${player.id}`}
            className="min-h-11 sm:min-h-0"
          >
            Ver detalle
          </TextLink>
          {canEdit ? (
            <TextLink
              href={`/dashboard/leagues/${leagueSlug}/players/${player.id}/edit`}
              variant="muted"
              className="min-h-11 sm:min-h-0"
            >
              Editar
            </TextLink>
          ) : null}
        </ToolbarActions>
      </CardContent>
    </Card>
  );
}
