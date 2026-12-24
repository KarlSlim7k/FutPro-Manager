import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ExternalTextLink } from "@/components/ui/external-text-link";
import { StatusBadge, type StatusBadgeVariant } from "@/components/ui/status-badge";
import { TextLink } from "@/components/ui/text-link";
import { ToolbarActions } from "@/components/ui/toolbar-actions";
import { TEAM_STATUS_LABELS } from "@/lib/labels/status-labels";
import type { Team } from "@/types/database";

type TeamCardData = Pick<
  Team,
  "id" | "name" | "slug" | "status" | "logo_url" | "primary_color" | "secondary_color" | "founded_year"
>;

interface TeamCardProps {
  leagueSlug: string;
  team: TeamCardData;
  canEdit?: boolean;
}

const statusVariants: Record<Team["status"], StatusBadgeVariant> = {
  active: "success",
  inactive: "neutral",
  archived: "warning",
};

export function TeamCard({ leagueSlug, team, canEdit = true }: TeamCardProps) {
  return (
    <Card className="flex h-full flex-col justify-between">
      <div>
        <CardHeader className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="line-clamp-2 text-lg">{team.name}</CardTitle>
              <Eyebrow className="font-medium">/{team.slug}</Eyebrow>
            </div>
            <StatusBadge variant={statusVariants[team.status]}>
              {TEAM_STATUS_LABELS[team.status]}
            </StatusBadge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {team.primary_color || team.secondary_color ? (
            <div className="flex gap-1">
              {[
                { name: "principal", color: team.primary_color },
                { name: "secundario", color: team.secondary_color },
              ].map(({ name, color }) =>
                color ? (
                  <span
                    key={name}
                    className="inline-flex h-4 w-4 rounded border border-gray-300"
                    style={{ backgroundColor: color }}
                  >
                    <span className="sr-only">
                      Color {name}: {color}
                    </span>
                  </span>
                ) : null
              )}
            </div>
          ) : null}

          {team.founded_year ? (
            <p className="text-sm text-gray-600">Fundación: {team.founded_year}</p>
          ) : null}

          {team.logo_url ? (
            <ExternalTextLink
              href={team.logo_url}
              className="inline-flex min-h-11 items-center text-sm font-medium sm:min-h-0"
              aria-label={`Abrir logo de ${team.name} en una nueva pestaña`}
            >
              Ver logo
            </ExternalTextLink>
          ) : null}
        </CardContent>
      </div>

      <CardContent className="pt-2">
        <ToolbarActions className="flex-row flex-wrap items-center gap-x-4 gap-y-0">
          <TextLink
            href={`/dashboard/leagues/${leagueSlug}/teams/${team.slug}`}
            className="min-h-11 sm:min-h-0"
          >
            Ver detalle
          </TextLink>
          <TextLink
            href={`/dashboard/leagues/${leagueSlug}/teams/${team.slug}/roster`}
            className="min-h-11 sm:min-h-0"
          >
            Plantilla
          </TextLink>
          {canEdit ? (
            <TextLink
              href={`/dashboard/leagues/${leagueSlug}/teams/${team.slug}/edit`}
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
