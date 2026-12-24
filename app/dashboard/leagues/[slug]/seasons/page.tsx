import { notFound, redirect } from "next/navigation";
import { PlanLimitPaywall } from "@/components/billing/plan-limit-paywall";
import { CreateSeasonForm } from "@/components/seasons/create-season-form";
import { SeasonCard } from "@/components/seasons/season-card";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormSectionCard } from "@/components/ui/form-section-card";
import { PageHeader } from "@/components/ui/page-header";
import { verifySeasonCreationLimit } from "@/lib/billing/plan-limits";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import type { League, Season } from "@/types/database";

type LeagueSummary = Pick<League, "id" | "name" | "slug">;
type SeasonListItem = Pick<Season, "id" | "name" | "slug" | "status" | "start_date" | "end_date">;

interface LeagueSeasonsPageProps {
  params: Promise<{ slug: string }>;
}

export default async function LeagueSeasonsPage({ params }: LeagueSeasonsPageProps) {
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

  const { data: seasonData, error: seasonsError } = await supabase
    .from("seasons")
    .select("id, name, slug, status, start_date, end_date")
    .eq("league_id", league.id)
    .order("start_date", { ascending: false });

  if (seasonsError) {
    throw seasonsError;
  }

  const seasons = (seasonData ?? []) as SeasonListItem[];

  const planLimit = permissions.canManageLeague
    ? await verifySeasonCreationLimit(supabase, league.id)
    : null;

  return (
    <section className="space-y-6">
      <PageHeader
        backHref={`/dashboard/leagues/${league.slug}`}
        backLabel="Volver al detalle de liga"
        title="Temporadas"
        description={
          <>
            Gestiona las temporadas de{" "}
            <span className="font-medium text-gray-900">{league.name}</span>.
          </>
        }
      />

      {permissions.canManageCatalog && planLimit && !planLimit.allowed ? (
        <PlanLimitPaywall item="otro torneo" check={planLimit} />
      ) : permissions.canManageCatalog ? (
        <FormSectionCard title="Nueva temporada">
          <CreateSeasonForm leagueSlug={league.slug} />
        </FormSectionCard>
      ) : (
        <Card>
          <CardContent className="py-6">
            <p className="text-sm text-gray-600">
              Tienes acceso de consulta a las temporadas de esta liga. Las acciones administrativas están disponibles para administradores de liga.
            </p>
          </CardContent>
        </Card>
      )}

      {seasons.length === 0 ? (
        <EmptyState
          title="Sin temporadas registradas"
          description="Esta liga aún no tiene temporadas visibles para tu usuario."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {seasons.map((season) => (
            <SeasonCard key={season.id} leagueSlug={league.slug} season={season} />
          ))}
        </div>
      )}
    </section>
  );
}
