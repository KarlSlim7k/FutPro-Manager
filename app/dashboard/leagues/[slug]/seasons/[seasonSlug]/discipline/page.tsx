import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ShieldAlert, AlertOctagon } from "lucide-react";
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

  // Fetch matches of the season
  const { data: matches } = await supabase
    .from("matches")
    .select("id, scheduled_at, status")
    .eq("league_id", league.id)
    .eq("season_id", season.id);

  const matchIds = (matches || []).map((m) => m.id);

  // Fetch card events in this season
  let events: Parameters<typeof calculateSeasonDiscipline>[0]["events"] = [];
  if (matchIds.length > 0) {
    const { data: eventsData } = await supabase
      .from("match_events")
      .select("id, match_id, player_id, team_id, event_type, created_at")
      .in("match_id", matchIds)
      .in("event_type", ["yellow_card", "red_card"]);

    events = eventsData || [];
  }

  // Fetch registrations in this season
  const { data: registrations } = await supabase
    .from("player_team_registrations")
    .select("id, player_id, team_id, jersey_number, status")
    .eq("league_id", league.id)
    .eq("season_id", season.id);

  const playerIds = [...new Set((registrations || []).map((r) => r.player_id))];
  const teamIds = [...new Set((registrations || []).map((r) => r.team_id))];

  // Fetch players and teams maps
  const [{ data: playersData }, { data: teamsData }] = await Promise.all([
    playerIds.length > 0
      ? supabase
          .from("players")
          .select("id, full_name, status")
          .in("id", playerIds)
      : Promise.resolve({ data: [] }),
    teamIds.length > 0
      ? supabase
          .from("teams")
          .select("id, name")
          .in("id", teamIds)
      : Promise.resolve({ data: [] }),
  ]);

  const playersMap = new Map((playersData || []).map((p) => [p.id, p]));
  const teamsMap = new Map((teamsData || []).map((t) => [t.id, t]));

  const summary = calculateSeasonDiscipline({
    matches: matches || [],
    events: events || [],
    registrations: registrations || [],
    playersMap,
    teamsMap,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Control Disciplinario: ${season.name}`}
        description={`Sanciones automáticas por tarjetas acumuladas y suspensiones en ${league.name}.`}
        action={
          <Link
            href={`/dashboard/leagues/${slug}/seasons/${seasonSlug}`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Volver a la Temporada
          </Link>
        }
      />

      {/* Disciplinary KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
              Tarjetas Amarillas
            </span>
            <span className="h-3 w-3 rounded-full bg-amber-400" aria-hidden />
          </div>
          <p className="mt-2 text-2xl font-black text-gray-900 font-mono">{summary.totalYellowCards}</p>
          <span className="text-xs text-gray-600">Acumuladas en {season.name}</span>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
              Tarjetas Rojas
            </span>
            <span className="h-3 w-3 rounded-full bg-red-500" aria-hidden />
          </div>
          <p className="mt-2 text-2xl font-black text-gray-900 font-mono">{summary.totalRedCards}</p>
          <span className="text-xs text-gray-600">Expulsiones directas</span>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-red-800">
              Suspendidos Activos
            </span>
            <AlertOctagon className="h-4 w-4 text-red-700" aria-hidden />
          </div>
          <p className="mt-2 text-2xl font-black text-red-800 font-mono">
            {summary.currentlySuspendedCount}
          </p>
          <span className="text-xs text-red-800">Inhabilitados para próxima jornada</span>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Al Límite (2 Amarillas)
            </span>
            <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden />
          </div>
          <p className="mt-2 text-2xl font-black text-amber-800 font-mono">
            {summary.playersAtRiskCount}
          </p>
          <span className="text-xs text-amber-800">En riesgo de suspensión</span>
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
