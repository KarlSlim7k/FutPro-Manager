import Link from "next/link";
import { Upload } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { PlanLimitPaywall } from "@/components/billing/plan-limit-paywall";
import { CreateTeamForm } from "@/components/teams/create-team-form";
import { TeamCard } from "@/components/teams/team-card";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormSectionCard } from "@/components/ui/form-section-card";
import { PageHeader } from "@/components/ui/page-header";
import { verifyTeamCreationLimit } from "@/lib/billing/plan-limits";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions, canManageTeam } from "@/lib/permissions/league-permissions";
import type { League, Team } from "@/types/database";

type LeagueSummary = Pick<League, "id" | "name" | "slug">;
type TeamListItem = Pick<
  Team,
  "id" | "name" | "slug" | "status" | "logo_url" | "primary_color" | "secondary_color" | "founded_year"
>;

interface LeagueTeamsPageProps {
  params: Promise<{ slug: string }>;
}

export default async function LeagueTeamsPage({ params }: LeagueTeamsPageProps) {
  const { slug } = await params;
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

  const permissions = await getLeaguePermissions({
    supabase,
    userId: user.id,
    leagueId: league.id,
  });

  const { data: teamData, error: teamsError } = await supabase
    .from("teams")
    .select("id, name, slug, status, logo_url, primary_color, secondary_color, founded_year")
    .eq("league_id", league.id)
    .order("created_at", { ascending: false });

  if (teamsError) {
    throw teamsError;
  }

  const teams = (teamData ?? []) as TeamListItem[];

  const planLimit = permissions.canManageLeague
    ? await verifyTeamCreationLimit(supabase, league.id)
    : null;
  const isAtTeamLimit = planLimit !== null && !planLimit.allowed;

  return (
    <section className="space-y-6">
      <PageHeader
        backHref={`/dashboard/leagues/${league.slug}`}
        backLabel="Volver al detalle de liga"
        title="Equipos"
        description={
          <>
            Gestiona los equipos de{" "}
            <span className="font-medium text-gray-900">{league.name}</span>.
          </>
        }
        action={
          permissions.canManageCatalog && !isAtTeamLimit ? (
            <Link
              href={`/dashboard/leagues/${league.slug}/teams/import`}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition-colors duration-150 sm:h-9 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
            >
              <Upload className="h-4 w-4" aria-hidden />
              Importar CSV
            </Link>
          ) : undefined
        }
      />

      {permissions.canManageCatalog && isAtTeamLimit ? (
        <PlanLimitPaywall item="más equipos" check={planLimit} />
      ) : permissions.canManageCatalog ? (
        <FormSectionCard title="Nuevo equipo">
          <CreateTeamForm leagueSlug={league.slug} />
        </FormSectionCard>
      ) : (
        <Card>
          <CardContent className="py-6">
            <p className="text-sm text-gray-600">
              Tienes acceso de consulta a los equipos de esta liga. Las acciones administrativas están disponibles para administradores de liga.
            </p>
          </CardContent>
        </Card>
      )}

      {teams.length === 0 ? (
        <EmptyState
          title="Sin equipos registrados"
          description="Esta liga aún no tiene equipos visibles para tu usuario."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {teams.map((team) => (
            <TeamCard
              key={team.id}
              leagueSlug={league.slug}
              team={team}
              canEdit={canManageTeam(permissions, team.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
