import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { TacticalBoard } from "@/components/teams/tactical-board";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions, isTeamStaff } from "@/lib/permissions/league-permissions";
import type { RosterRegistration } from "@/lib/teams/roster-registration";

interface TeamTacticsPageProps {
  params: Promise<{ slug: string; teamSlug: string }>;
}

export default async function TeamTacticsPage({ params }: TeamTacticsPageProps) {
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
    .select("id, name, slug")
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

  // Fetch registered players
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

  const players = (registrations || []).map((r) => ({
    id: r.players.id,
    full_name: r.players.full_name,
    preferred_number: r.jersey_number,
    preferred_position: r.players.preferred_position,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Pizarra táctica: ${team.name}`}
        description={`Diseño de esquema de juego y parado táctico de ${team.name}.`}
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

      <TacticalBoard teamName={team.name} players={players} />
    </div>
  );
}
