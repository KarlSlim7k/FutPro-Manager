import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SectionLinkList } from "@/components/teams/section-link-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ExternalTextLink } from "@/components/ui/external-text-link";
import { PageHeader } from "@/components/ui/page-header";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions, canManageTeam } from "@/lib/permissions/league-permissions";
import { EntityImagePreview } from "@/components/media/entity-image-preview";
import { EntityImageUploadForm } from "@/components/media/entity-image-upload-form";
import { updateTeamLogoAction } from "@/app/dashboard/leagues/[slug]/teams/[teamSlug]/media/actions";
import type { League, Team } from "@/types/database";
import { formatInstant } from "@/lib/dates/format-panel-date";
import { TEAM_STATUS_LABELS } from "@/lib/labels/status-labels";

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
  const teamPath = `/dashboard/leagues/${league.slug}/teams/${team.slug}`;
  const sections = [
    { href: `${teamPath}/roster`, label: "Plantilla", description: "Jugadores inscritos por temporada" },
    {
      href: `/dashboard/leagues/${league.slug}/players`,
      label: "Jugadores de la liga",
      description: "Todos los jugadores que puedes inscribir",
    },
    { href: `${teamPath}/tactics`, label: "Pizarra táctica", description: "Formación y titulares" },
    { href: `${teamPath}/callups`, label: "Convocatoria", description: "Citados para el partido y aviso por WhatsApp" },
    { href: `${teamPath}/cooperacha`, label: "Cooperacha y finanzas", description: "Cobro de arbitraje y cuotas" },
    { href: `${teamPath}/staff`, label: "Cuerpo técnico", description: "Entrenadores y directivos del equipo" },
    {
      href: `/dashboard/leagues/${league.slug}/matches`,
      label: "Partidos",
      description: "Programación de la liga",
    },
  ];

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
          canManageThisTeam ? (
            <Link
              href={`${teamPath}/edit`}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition-colors duration-150 sm:h-9 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
            >
              Editar equipo
            </Link>
          ) : undefined
        }
      />

      <SectionLinkList label="Secciones del equipo" links={sections} />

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
            <Eyebrow>Dirección en la web</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{team.slug}</p>
          </div>
          <div>
            <Eyebrow>Estado</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{TEAM_STATUS_LABELS[team.status]}</p>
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
            <Eyebrow>Color principal</Eyebrow>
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
    </section>
  );
}
