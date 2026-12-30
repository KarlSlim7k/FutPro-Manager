import { notFound, redirect } from "next/navigation";
import { EditMatchForm } from "@/components/matches/edit-match-form";
import { MatchScore } from "@/components/matches/match-score";
import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { PageHeader } from "@/components/ui/page-header";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import { createClient } from "@/lib/supabase/server";
import type { League, Match, Season, Team, Venue } from "@/types/database";
import { formatInstant } from "@/lib/dates/format-panel-date";

type LeagueSummary = Pick<League, "id" | "name" | "slug">;
type MatchEditable = Pick<
  Match,
  | "id"
  | "season_id"
  | "home_team_id"
  | "away_team_id"
  | "venue_id"
  | "scheduled_at"
  | "status"
  | "home_score"
  | "away_score"
  | "round_name"
>;
type SeasonSummary = Pick<Season, "id" | "name">;
type TeamSummary = Pick<Team, "id" | "name">;
type VenueOption = Pick<Venue, "id" | "name">;

interface EditMatchPageProps {
  params: Promise<{ slug: string; matchId: string }>;
}

function formatDateTime(value: string | null) {
  return formatInstant(value, { dateStyle: "full", timeStyle: "short" });
}

export default async function EditMatchPage({ params }: EditMatchPageProps) {
  const { slug, matchId } = await params;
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

  const { data: matchData, error: matchError } = await supabase
    .from("matches")
    .select("id, season_id, home_team_id, away_team_id, venue_id, scheduled_at, status, home_score, away_score, round_name")
    .eq("id", matchId)
    .eq("league_id", league.id)
    .maybeSingle();

  if (matchError) {
    throw matchError;
  }

  if (!matchData) {
    notFound();
  }

  const match = matchData as MatchEditable;

  const [seasonResult, teamsResult, venuesResult] = await Promise.all([
    supabase
      .from("seasons")
      .select("id, name")
      .eq("id", match.season_id)
      .eq("league_id", league.id)
      .maybeSingle(),
    supabase
      .from("teams")
      .select("id, name")
      .in("id", [match.home_team_id, match.away_team_id])
      .eq("league_id", league.id),
    supabase.from("venues").select("id, name").eq("league_id", league.id).order("name", { ascending: true }),
  ]);

  if (seasonResult.error) throw seasonResult.error;
  if (teamsResult.error) throw teamsResult.error;
  if (venuesResult.error) throw venuesResult.error;

  const season = seasonResult.data as SeasonSummary | null;
  const teams = (teamsResult.data ?? []) as TeamSummary[];
  const venues = (venuesResult.data ?? []) as VenueOption[];

  const teamsMap = new Map(teams.map((team) => [team.id, team.name]));
  const homeTeamName = teamsMap.get(match.home_team_id) ?? "Equipo local";
  const awayTeamName = teamsMap.get(match.away_team_id) ?? "Equipo visitante";

  const permissions = await getLeaguePermissions({
    supabase,
    userId: user.id,
    leagueId: league.id,
  });

  if (!permissions.canManageMatches) {
    return (
      <section className="space-y-6">
        <PageHeader
          backHref={`/dashboard/leagues/${league.slug}/matches/${match.id}`}
          backLabel="Volver al detalle del partido"
          title="Editar partido"
          description={`${homeTeamName} vs ${awayTeamName}`}
        />
        <Card>
          <CardContent className="py-6">
            <p className="text-sm text-gray-600">
              Acceso restringido: solo los administradores de liga pueden modificar la programación, sede y jornada de este partido.
            </p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <PageHeader
        backHref={`/dashboard/leagues/${league.slug}/matches/${match.id}`}
        backLabel="Volver al detalle del partido"
        title="Editar partido"
        description={`${homeTeamName} vs ${awayTeamName}`}
      />

      <Card>
        <CardHeader>
          <CardTitle>Contexto del partido</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Eyebrow>Temporada</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{season?.name ?? "No disponible"}</p>
          </div>
          <div>
            <Eyebrow>Estado actual</Eyebrow>
            <p className="mt-1">
              <MatchStatusBadge status={match.status} />
            </p>
          </div>
          <div>
            <Eyebrow>Equipo local</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{homeTeamName}</p>
          </div>
          <div>
            <Eyebrow>Equipo visitante</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{awayTeamName}</p>
          </div>
          <div>
            <Eyebrow>Marcador actual</Eyebrow>
            <p className="mt-1">
              <MatchScore status={match.status} homeScore={match.home_score} awayScore={match.away_score} />
            </p>
          </div>
          <div>
            <Eyebrow>Fecha programada actual</Eyebrow>
            <p className="mt-1 text-sm tabular-nums text-gray-900">{formatDateTime(match.scheduled_at)}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Programación y estado básico</CardTitle>
        </CardHeader>
        <CardContent>
          <EditMatchForm
            leagueSlug={league.slug}
            matchId={match.id}
            currentMatch={match}
            venues={venues.map((venue) => ({ id: venue.id, name: venue.name }))}
          />
        </CardContent>
      </Card>
    </section>
  );
}
