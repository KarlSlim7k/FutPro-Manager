import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ShieldAlert, AlertOctagon } from "lucide-react";
import { LoadErrorNotice } from "@/components/dashboard/load-error-notice";
import { PageHeader } from "@/components/ui/page-header";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import { calculateSeasonDiscipline } from "@/lib/discipline/discipline-engine";
import { DisciplineTable } from "@/components/discipline/discipline-table";

interface DisciplinePageProps {
  params: Promise<{ slug: string; seasonSlug: string }>;
}

export default async function SeasonDisciplinePage({ params }: DisciplinePageProps) {
  const { slug, seasonSlug } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: league, error: leagueError } = await supabase
    .from("leagues")
    .select("id, name, slug")
    .eq("slug", slug)
    .single();

  if (leagueError || !league) {
    notFound();
  }

  const permissions = await getLeaguePermissions({
    supabase,
    userId: user.id,
    leagueId: league.id,
  });

  const { data: season, error: seasonError } = await supabase
    .from("seasons")
    .select("id, name, slug")
    .eq("league_id", league.id)
    .eq("slug", seasonSlug)
    .single();

  if (seasonError || !season) {
    notFound();
  }

  // Registra código y mensaje (sin datos personales) y marca la carga como fallida.
  let loadFailed = false;
  const reportLoadError = (
    source: string,
    error: { code?: string; message: string } | null
  ) => {
    if (!error) return;
    loadFailed = true;
    console.error(`Control disciplinario: no se pudo cargar ${source}`, {
      code: error.code,
      message: error.message,
    });
  };

  // Fetch matches of the season
  const { data: matches, error: matchesError } = await supabase
    .from("matches")
    .select("id, scheduled_at, status")
    .eq("league_id", league.id)
    .eq("season_id", season.id);
  reportLoadError("matches", matchesError);

  const matchIds = (matches || []).map((m) => m.id);

  // Fetch card events in this season
  let events: Parameters<typeof calculateSeasonDiscipline>[0]["events"] = [];
  if (matchIds.length > 0) {
    const { data: eventsData, error: eventsError } = await supabase
      .from("match_events")
      .select("id, match_id, player_id, team_id, event_type, created_at")
      .in("match_id", matchIds)
      .in("event_type", ["yellow_card", "red_card"]);
    reportLoadError("match_events", eventsError);

    events = eventsData || [];
  }

  // Fetch registrations in this season (la temporada ya acota la liga)
  const { data: registrations, error: registrationsError } = await supabase
    .from("player_team_registrations")
    .select("id, player_id, team_id, jersey_number, status")
    .eq("season_id", season.id);
  reportLoadError("player_team_registrations", registrationsError);

  const playerIds = [...new Set((registrations || []).map((r) => r.player_id))];
  const teamIds = [...new Set((registrations || []).map((r) => r.team_id))];

  // Fetch players and teams maps
  const [
    { data: playersData, error: playersError },
    { data: teamsData, error: teamsError },
  ] = await Promise.all([
    playerIds.length > 0
      ? supabase
          .from("players")
          .select("id, full_name, status")
          .in("id", playerIds)
      : Promise.resolve({ data: [], error: null }),
    teamIds.length > 0
      ? supabase
          .from("teams")
          .select("id, name")
          .in("id", teamIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  reportLoadError("players", playersError);
  reportLoadError("teams", teamsError);

  const header = (
    <PageHeader
      title="Control disciplinario"
      description={`${season.name} · ${league.name}. Sanciones automáticas por tarjetas acumuladas y suspensiones.`}
      action={
        <Link
          href={`/dashboard/leagues/${slug}/seasons/${seasonSlug}`}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition-colors duration-150 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2 sm:h-9"
        >
          <ArrowLeft className="h-4 w-4 text-gray-500" aria-hidden />
          Volver a la temporada
        </Link>
      }
    />
  );

  if (loadFailed) {
    return (
      <div className="space-y-6">
        {header}
        <LoadErrorNotice title="No se pudo cargar el control disciplinario" />
      </div>
    );
  }

  const playersMap = new Map((playersData || []).map((p) => [p.id, p]));
  const teamsMap = new Map((teamsData || []).map((t) => [t.id, t]));

  const summary = calculateSeasonDiscipline({
    matches: matches || [],
    events: events || [],
    registrations: registrations || [],
    playersMap,
    teamsMap,
  });

  const hasSuspended = summary.currentlySuspendedCount > 0;
  const hasAtRisk = summary.playersAtRiskCount > 0;

  return (
    <div className="space-y-6">
      {header}

      {/* Disciplinary KPI Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-600">Tarjetas amarillas</span>
            <span className="h-3 w-3 shrink-0 rounded-full bg-amber-400" aria-hidden />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-gray-900">
            {summary.totalYellowCards}
          </p>
          <span className="text-xs text-gray-600">Acumuladas en {season.name}</span>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-600">Tarjetas rojas</span>
            <span className="h-3 w-3 shrink-0 rounded-full bg-red-500" aria-hidden />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-gray-900">
            {summary.totalRedCards}
          </p>
          <span className="text-xs text-gray-600">Expulsiones directas</span>
        </div>

        <div
          className={`rounded-xl border p-4 shadow-sm ${
            hasSuspended ? "border-red-200 bg-red-50" : "border-gray-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-medium ${hasSuspended ? "text-red-800" : "text-gray-600"}`}>
              Suspendidos activos
            </span>
            <AlertOctagon
              className={`h-4 w-4 shrink-0 ${hasSuspended ? "text-red-700" : "text-gray-500"}`}
              aria-hidden
            />
          </div>
          <p
            className={`mt-2 font-display text-2xl font-semibold tabular-nums ${
              hasSuspended ? "text-red-800" : "text-gray-900"
            }`}
          >
            {summary.currentlySuspendedCount}
          </p>
          <span className={`text-xs ${hasSuspended ? "text-red-800" : "text-gray-600"}`}>
            Inhabilitados para la próxima jornada
          </span>
        </div>

        <div
          className={`rounded-xl border p-4 shadow-sm ${
            hasAtRisk ? "border-amber-200 bg-amber-50" : "border-gray-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-medium ${hasAtRisk ? "text-amber-800" : "text-gray-600"}`}>
              Al límite (2 amarillas)
            </span>
            <ShieldAlert
              className={`h-4 w-4 shrink-0 ${hasAtRisk ? "text-amber-700" : "text-gray-500"}`}
              aria-hidden
            />
          </div>
          <p
            className={`mt-2 font-display text-2xl font-semibold tabular-nums ${
              hasAtRisk ? "text-amber-800" : "text-gray-900"
            }`}
          >
            {summary.playersAtRiskCount}
          </p>
          <span className={`text-xs ${hasAtRisk ? "text-amber-800" : "text-gray-600"}`}>
            En riesgo de suspensión
          </span>
        </div>
      </div>

      {/* Disciplinary Table */}
      <DisciplineTable
        leagueSlug={slug}
        seasonSlug={seasonSlug}
        initialRecords={summary.playerRecords}
        canManage={permissions.canManageLeague}
      />
    </div>
  );
}
