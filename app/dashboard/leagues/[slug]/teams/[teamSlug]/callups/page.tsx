import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { MatchCallupManager, type MatchOption } from "@/components/teams/match-callup-manager";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions, isTeamStaff } from "@/lib/permissions/league-permissions";
import type { RosterRegistration } from "@/lib/teams/roster-registration";
import type { Match } from "@/types/database";

interface TeamCallupsPageProps {
  params: Promise<{ slug: string; teamSlug: string }>;
}

export default async function TeamCallupsPage({ params }: TeamCallupsPageProps) {
  const { slug, teamSlug } = await params;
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

  const { data: team, error: teamError } = await supabase
    .from("teams")
    .select("id, name, slug, primary_color, secondary_color")
    .eq("league_id", league.id)
    .eq("slug", teamSlug)
    .single();

  if (teamError || !team) {
    notFound();
  }

  const permissions = await getLeaguePermissions({
    supabase,
    userId: user.id,
    leagueId: league.id,
  });

  const isStaff = isTeamStaff(permissions, team.id);
  if (!isStaff && !permissions.canManageLeague) {
    redirect(`/dashboard/leagues/${slug}/teams/${teamSlug}`);
  }

  // Fetch upcoming matches for this team
  const { data: matchesData } = await supabase
    .from("matches")
    .select(`
      id,
      round_name,
      scheduled_at,
      home_team_id,
      away_team_id,
      venues (name)
    `)
    .eq("league_id", league.id)
    .or(`home_team_id.eq.${team.id},away_team_id.eq.${team.id}`)
    .in("status", ["scheduled", "in_progress"])
    .order("scheduled_at", { ascending: true })
    .limit(10);

  // Fetch team opponent names
  const opponentIds = [
    ...new Set(
      (matchesData || []).map((m) =>
        m.home_team_id === team.id ? m.away_team_id : m.home_team_id
      )
    ),
  ];

  let opponentMap = new Map<string, string>();
  if (opponentIds.length > 0) {
    const { data: opponents } = await supabase
      .from("teams")
      .select("id, name")
      .in("id", opponentIds);

    opponentMap = new Map((opponents || []).map((o) => [o.id, o.name]));
  }

  type UpcomingMatch = Pick<Match, "id" | "round_name" | "scheduled_at" | "home_team_id" | "away_team_id"> & {
    venues: { name: string } | null;
  };
  const upcomingMatches: MatchOption[] = ((matchesData || []) as unknown as UpcomingMatch[]).map((m) => {
    const isHome = m.home_team_id === team.id;
    const opponentId = isHome ? m.away_team_id : m.home_team_id;
    return {
      id: m.id,
      opponentName: opponentMap.get(opponentId) || "Rival",
      roundName: m.round_name || "Partido",
      scheduledAt: m.scheduled_at,
      venueName: m.venues?.name || null,
      isHome,
    };
  });

  // Fetch active roster players
  const { data: registrations } = await supabase
    .from("player_team_registrations")
    .select(`
      id,
      jersey_number,
      players!inner (
        id,
        full_name,
        preferred_position
      )
    `)
    .eq("team_id", team.id)
    .eq("status", "active")
    .returns<RosterRegistration[]>();

  const rosterPlayers = (registrations || []).map((r) => ({
    id: r.players.id,
    full_name: r.players.full_name,
    preferred_number: r.jersey_number,
    preferred_position: r.players.preferred_position,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Convocatoria de partido: ${team.name}`}
        description="Cita a tu nómina de jugadores y comparte el llamado oficial por WhatsApp."
        action={
          <Link
            href={`/dashboard/leagues/${slug}/teams/${teamSlug}`}
            className="inline-flex items-center gap-1.5 min-h-11 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-900 transition-colors duration-150 sm:min-h-9 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4 text-gray-500" aria-hidden />
            Volver al equipo
          </Link>
        }
      />

      <MatchCallupManager
        teamName={team.name}
        primaryColor={team.primary_color}
        secondaryColor={team.secondary_color}
        upcomingMatches={upcomingMatches}
        rosterPlayers={rosterPlayers}
      />
    </div>
  );
}
