import { notFound, redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ExternalTextLink } from "@/components/ui/external-text-link";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";
import { ToolbarActions } from "@/components/ui/toolbar-actions";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions, canManageTeam } from "@/lib/permissions/league-permissions";
import { EntityImagePreview } from "@/components/media/entity-image-preview";
import { EntityImageUploadForm } from "@/components/media/entity-image-upload-form";
import { updateTeamLogoAction } from "@/app/dashboard/leagues/[slug]/teams/[teamSlug]/media/actions";
import type { League, Team } from "@/types/database";
import { formatInstant } from "@/lib/dates/format-panel-date";

type LeagueSummary = Pick<League, "id" | "name" | "slug">;
type TeamDetail = Pick<
  Team,
  | "id"
  | "name"
  | "slug"
  | "status"
  | "logo_url"
  | "primary_color"
  | "secondary_color"
  | "founded_year"
  | "created_at"
>;

interface TeamDetailPageProps {
  params: Promise<{ slug: string; teamSlug: string }>;
}

function formatStatus(status: Team["status"]) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatDateTime(date: string) {
  return formatInstant(date, { dateStyle: "full", timeStyle: "short" });
}

export default async function TeamDetailPage({ params }: TeamDetailPageProps) {
  const { slug, teamSlug } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: leagueData, error: leagueError } = await supabase
    .from("leagues")
    .select("id, name, slug")
    .eq("slug", slug)
    .maybeSingle();

  if (leagueError) {
    throw leagueError;
  }

  if (!leagueData) {
    notFound();
  }

  const league = leagueData as LeagueSummary;

  const { data: teamData, error: teamError } = await supabase
    .from("teams")
    .select("id, name, slug, status, logo_url, primary_color, secondary_color, founded_year, created_at")
    .eq("league_id", league.id)
    .eq("slug", teamSlug)
    .maybeSingle();

  if (teamError) {
    throw teamError;
  }

  if (!teamData) {
    notFound();
  }

  const team = teamData as TeamDetail;
  const permissions = await getLeaguePermissions({ supabase, userId: user.id, leagueId: league.id });
  const canManageThisTeam = canManageTeam(permissions, team.id);

  return (
    <section className="space-y-6">
      <PageHeader
        backHref={`/dashboard/leagues/${league.slug}/teams`}
        backLabel="Volver a equipos"
        title={team.name}
        description={
          <>
            Liga: <span className="font-medium text-gray-900">{league.name}</span>
          </>
        }
        action={
          <ToolbarActions>
            <TextLink href={`/dashboard/leagues/${league.slug}/teams/${team.slug}/tactics`}>
              Pizarra táctica
            </TextLink>
            <TextLink href={`/dashboard/leagues/${league.slug}/teams/${team.slug}/callups`}>
              Convocatoria
            </TextLink>
            <TextLink href={`/dashboard/leagues/${league.slug}/teams/${team.slug}/cooperacha`}>
              Cooperacha
            </TextLink>
            <TextLink href={`/dashboard/leagues/${league.slug}/teams/${team.slug}/roster`}>
              Ver plantilla
            </TextLink>
            <TextLink href={`/dashboard/leagues/${league.slug}/teams/${team.slug}/staff`}>
              Staff
            </TextLink>
            {canManageThisTeam ? (
              <TextLink href={`/dashboard/leagues/${league.slug}/teams/${team.slug}/edit`}>
                Editar equipo
              </TextLink>
            ) : null}
          </ToolbarActions>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Información del equipo</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Eyebrow>Nombre</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{team.name}</p>
          </div>
          <div>
            <Eyebrow>Slug</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{team.slug}</p>
          </div>
          <div>
            <Eyebrow>Estado</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{formatStatus(team.status)}</p>
          </div>
          <div>
            <Eyebrow>Fecha de creación</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{formatDateTime(team.created_at)}</p>
          </div>
          <div>
            <Eyebrow>Logo</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">
              {team.logo_url ? (
                <ExternalTextLink
                  href={team.logo_url}
                  className="font-medium"
                >
                  Ver logo
                </ExternalTextLink>
              ) : (
                "No definido"
              )}
            </p>
          </div>
          <div>
            <Eyebrow>Año de fundación</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">
              {team.founded_year ? String(team.founded_year) : "No definido"}
            </p>
          </div>
          <div>
            <Eyebrow>Color primario</Eyebrow>
            <div className="mt-1 flex items-center gap-2 text-sm text-gray-900">
              {team.primary_color ? (
                <>
                  <span
                    className="inline-flex h-4 w-4 rounded border border-gray-300"
                    style={{ backgroundColor: team.primary_color }}
                  />
                  {team.primary_color}
                </>
              ) : (
                "No definido"
              )}
            </div>
          </div>
          <div>
            <Eyebrow>Color secundario</Eyebrow>
            <div className="mt-1 flex items-center gap-2 text-sm text-gray-900">
              {team.secondary_color ? (
                <>
                  <span
                    className="inline-flex h-4 w-4 rounded border border-gray-300"
                    style={{ backgroundColor: team.secondary_color }}
                  />
                  {team.secondary_color}
                </>
              ) : (
                "No definido"
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card><CardHeader><CardTitle>Logo de equipo</CardTitle></CardHeader><CardContent className="space-y-4">
        <EntityImagePreview imageUrl={team.logo_url} alt={`Logo de ${team.name}`} label="Logo" />
        {canManageThisTeam ? (
          <EntityImageUploadForm
            action={updateTeamLogoAction.bind(null, league.slug, team.slug)}
            helpText="Permitidos: JPG, PNG, WEBP. Máximo: 2 MB."
            buttonText="Actualizar logo"
            accept="image/jpeg,image/png,image/webp"
          />
        ) : null}
      </CardContent></Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>Plantilla / Jugadores</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Registra jugadores por temporada y consulta la plantilla activa del equipo.
            </p>
            <TextLink
              href={`/dashboard/leagues/${league.slug}/teams/${team.slug}/roster`}
            >
              Ver plantilla
            </TextLink>
            <TextLink
              href={`/dashboard/leagues/${league.slug}/players`}
            >
              Ver jugadores de la liga
            </TextLink>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Staff / Cuerpo técnico</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Administra los directivos, entrenadores y cuerpo técnico del equipo.
            </p>
            <TextLink
              href={`/dashboard/leagues/${league.slug}/teams/${team.slug}/staff`}
            >
              Ver staff del equipo
            </TextLink>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Partidos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Consulta la programación de partidos de la liga.
            </p>
            <TextLink
              href={`/dashboard/leagues/${league.slug}/matches`}
            >
              Ver partidos
            </TextLink>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Convocatorias de juego</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Prepara la nómina de citados para el fin de semana y compártela a WhatsApp.
            </p>
            <TextLink
              href={`/dashboard/leagues/${league.slug}/teams/${team.slug}/callups`}
            >
              Gestionar convocatoria
            </TextLink>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cooperacha y Finanzas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Control de pagos semanales de arbitraje, cuotas y cooperachas de jugadores.
            </p>
            <TextLink
              href={`/dashboard/leagues/${league.slug}/teams/${team.slug}/cooperacha`}
            >
              Control de cooperacha
            </TextLink>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
