import { notFound } from "next/navigation";
import { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { ChalkLine } from "@/components/public/chalk-line";
import { PublicButton } from "@/components/public/public-button";
import { PublicLeagueHeader } from "@/components/public/public-league-header";
import { PublicNav } from "@/components/public/public-nav";
import { PublicBreadcrumbs } from "@/components/public/public-breadcrumbs";
import { PublicMatchEvents } from "@/components/public/public-match-events";
import { PublicLiveMatchHeader } from "@/components/public/public-live-match-header";
import { MatchShareCard } from "@/components/social/match-share-card";
import { createPublicClient } from "@/lib/supabase/public";
import { getPublicLeagueBySlug } from "@/lib/leagues/get-public-league";
import { formatMatchDateTimeFull } from "@/lib/dates/format-match-date";
import type { Match, Season, Team, Venue, MatchEvent, Player } from "@/types/database";

export const revalidate = 60;

export async function generateStaticParams() {
  const supabase = createPublicClient();
  const { data: leagues } = await supabase
    .from("leagues")
    .select("id, slug")
    .eq("is_public", true)
    .eq("status", "active");

  if (!leagues || leagues.length === 0) return [];

  const leagueIds = leagues.map((l) => l.id);
  const leagueMap = new Map(leagues.map((l) => [l.id, l.slug]));

  const { data: matches } = await supabase
    .from("matches")
    .select("id, league_id")
    .in("league_id", leagueIds)
    .order("scheduled_at", { ascending: false })
    .limit(50);

  return (matches ?? []).map((m) => ({
    slug: leagueMap.get(m.league_id) ?? "",
    matchId: m.id,
  }));
}

type MatchDetail = Pick<
  Match,
  | "id"
  | "league_id"
  | "season_id"
  | "home_team_id"
  | "away_team_id"
  | "venue_id"
  | "scheduled_at"
  | "status"
  | "home_score"
  | "away_score"
  | "round_name"
  | "created_at"
  | "updated_at"
>;
type SeasonDetail = Pick<Season, "id" | "name" | "slug" | "status" | "start_date" | "end_date">;
type TeamDetail = Pick<Team, "id" | "name" | "slug" | "status" | "logo_url">;
type VenueDetail = Pick<Venue, "id" | "name" | "address" | "city" | "state">;
type MatchEventItem = Pick<
  MatchEvent,
  "id" | "team_id" | "player_id" | "event_type" | "minute" | "notes" | "created_at"
>;
type PlayerItem = Pick<Player, "id" | "full_name">;

interface PublicMatchDetailPageProps {
  params: Promise<{ slug: string; matchId: string }>;
}

export async function generateMetadata({ params }: PublicMatchDetailPageProps): Promise<Metadata> {
  const { slug, matchId } = await params;
  const leagueData = await getPublicLeagueBySlug(slug);

  if (!leagueData) {
    return { title: "Partido no encontrado | FutPro Manager" };
  }

  const supabase = createPublicClient();

  const { data: matchData } = await supabase
    .from("matches")
    .select("home_team_id, away_team_id, status, home_score, away_score")
    .eq("league_id", leagueData.id)
    .eq("id", matchId)
    .maybeSingle();

  if (!matchData) {
    return { title: "Partido no encontrado | FutPro Manager" };
  }

  const { data: teamsData } = await supabase
    .from("teams")
    .select("id, name")
    .eq("league_id", leagueData.id)
    .in("id", [matchData.home_team_id, matchData.away_team_id]);

  const teamsMap = new Map((teamsData ?? []).map((t) => [t.id, t.name]));
  const homeTeamName = teamsMap.get(matchData.home_team_id) ?? "Equipo local";
  const awayTeamName = teamsMap.get(matchData.away_team_id) ?? "Equipo visitante";

  // Sin los dos marcadores no se anuncia resultado: nunca un 0 - 0 inventado.
  const { status, home_score: homeScore, away_score: awayScore } = matchData;
  const result =
    status === "completed" && homeScore !== null && awayScore !== null
      ? `${homeTeamName} ${homeScore} - ${awayScore} ${awayTeamName}`
      : null;

  const title = `${result ?? `${homeTeamName} vs ${awayTeamName}`} - ${leagueData.name} | FutPro Manager`;
  const description = result
    ? `Resultado final: ${result} en ${leagueData.name}.`
    : `Detalle público del partido ${homeTeamName} vs ${awayTeamName} en ${leagueData.name}.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      locale: "es_MX",
      siteName: "FutPro Manager",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PublicMatchDetailPage({ params }: PublicMatchDetailPageProps) {
  const { slug, matchId } = await params;
  const league = await getPublicLeagueBySlug(slug);

  if (!league) {
    notFound();
  }

  const supabase = createPublicClient();

  const { data: matchData, error: matchError } = await supabase
    .from("matches")
    .select(
      "id, league_id, season_id, home_team_id, away_team_id, venue_id, scheduled_at, status, home_score, away_score, round_name, created_at, updated_at"
    )
    .eq("league_id", league.id)
    .eq("id", matchId)
    .maybeSingle();

  if (matchError) {
    throw matchError;
  }

  if (!matchData) {
    notFound();
  }

  const match = matchData as MatchDetail;

  const [
    { data: seasonData, error: seasonError },
    { data: teamsData, error: teamsError },
  ] = await Promise.all([
    supabase
      .from("seasons")
      .select("id, name, slug, status, start_date, end_date")
      .eq("id", match.season_id)
      .eq("league_id", league.id)
      .maybeSingle(),
    supabase
      .from("teams")
      .select("id, name, slug, status, logo_url")
      .eq("league_id", league.id)
      .in("id", [match.home_team_id, match.away_team_id]),
  ]);

  if (seasonError) throw seasonError;
  if (teamsError) throw teamsError;

  const season = seasonData as SeasonDetail | null;
  const teams = (teamsData ?? []) as TeamDetail[];
  const teamsMap = new Map(teams.map((t) => [t.id, t]));

  const homeTeam = teamsMap.get(match.home_team_id);
  const awayTeam = teamsMap.get(match.away_team_id);

  const homeTeamData = {
    id: homeTeam?.id ?? match.home_team_id,
    name: homeTeam?.name ?? "Equipo local",
    slug: homeTeam?.slug ?? "",
    logo_url: homeTeam?.logo_url ?? null,
  };

  const awayTeamData = {
    id: awayTeam?.id ?? match.away_team_id,
    name: awayTeam?.name ?? "Equipo visitante",
    slug: awayTeam?.slug ?? "",
    logo_url: awayTeam?.logo_url ?? null,
  };

  let venue: VenueDetail | null = null;
  if (match.venue_id) {
    const { data: venueData, error: venueError } = await supabase
      .from("venues")
      .select("id, name, address, city, state")
      .eq("id", match.venue_id)
      .eq("league_id", league.id)
      .maybeSingle();

    if (venueError) throw venueError;
    venue = venueData as VenueDetail | null;
  }

  let events: MatchEventItem[] = [];
  let eventPlayers: PlayerItem[] = [];

  const { data: eventsData, error: eventsError } = await supabase
    .from("match_events")
    .select("id, team_id, player_id, event_type, minute, notes, created_at")
    .eq("match_id", match.id)
    .order("minute", { ascending: true })
    .order("created_at", { ascending: true });

  if (!eventsError && eventsData) {
    events = eventsData as MatchEventItem[];

    const playerIds = [...new Set(events.filter((e) => e.player_id).map((e) => e.player_id!))];
    if (playerIds.length > 0) {
      const { data: playersData, error: playersError } = await supabase
        .from("players")
        .select("id, full_name")
        .eq("league_id", league.id)
        .in("id", playerIds);

      if (!playersError && playersData) {
        eventPlayers = playersData as PlayerItem[];
      }
    }
  }

  const venueText = venue
    ? [venue.name, venue.address, venue.city, venue.state].filter(Boolean).join(" · ")
    : match.status === "completed"
      ? "Sede no disponible"
      : "Sin sede asignada";

  return (
    <main className="w-full">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pb-0 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <PublicLeagueHeader league={league} />
        <PublicNav leagueSlug={league.slug} />
        <PublicBreadcrumbs
          items={[
            { label: league.name, href: `/liga/${league.slug}` },
            { label: "Partidos", href: `/liga/${league.slug}/matches` },
            { label: `${homeTeamData.name} vs ${awayTeamData.name}` },
          ]}
        />

        {/* El marcador es el momento: equipos, resultado, estado y jornada viven aquí. */}
        <PublicLiveMatchHeader
          leagueSlug={league.slug}
          initialMatch={match}
          homeTeam={homeTeamData}
          awayTeam={awayTeamData}
        />

        {/* Ficha: solo lo que el marcador no dice. */}
        <section
          aria-labelledby="datos-partido"
          className="rounded-2xl border border-pub-line bg-pub-card p-5 sm:p-6"
        >
          <h2 id="datos-partido" className="font-display text-xl font-medium text-pub-ink">
            Datos del partido
          </h2>
          <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-pub-muted">Fecha y hora</dt>
              <dd className="mt-1 text-pub-ink">{formatMatchDateTimeFull(match.scheduled_at)}</dd>
            </div>
            <div>
              <dt className="text-sm text-pub-muted">Sede</dt>
              <dd className="mt-1 text-pub-ink">{venueText}</dd>
            </div>
            {season ? (
              <div>
                <dt className="text-sm text-pub-muted">Temporada</dt>
                <dd className="mt-1 text-pub-ink">{season.name}</dd>
              </div>
            ) : null}
          </dl>

          {/* Difusión y redes */}
          <div className="mt-6 flex flex-col gap-4 border-t border-pub-line pt-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-sm">
              <h3 className="text-base font-medium text-pub-ink">Difusión y redes</h3>
              <p className="mt-1 text-sm text-pub-soft">
                Comparte el marcador por WhatsApp o descarga la imagen oficial para redes sociales.
              </p>
            </div>
            <MatchShareCard
              leagueName={league.name}
              seasonName={season?.name}
              roundName={match.round_name}
              homeTeamName={homeTeamData.name}
              awayTeamName={awayTeamData.name}
              homeScore={match.home_score}
              awayScore={match.away_score}
              matchStatus={match.status}
              matchDate={formatMatchDateTimeFull(match.scheduled_at)}
              theme="dark"
              imageUrl={`/liga/${league.slug}/matches/${match.id}/opengraph-image`}
            />
          </div>

          <div className="mt-5 border-t border-pub-line pt-4">
            <div className="-ml-3 flex flex-wrap gap-2">
              <PublicButton href={`/liga/${league.slug}/matches`} variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                Ver todos los partidos
              </PublicButton>
              <PublicButton href={`/liga/${league.slug}/standings`} variant="ghost" size="sm">
                Tabla de posiciones
              </PublicButton>
            </div>
          </div>
        </section>

        <ChalkLine className="my-2" />

        <section aria-labelledby="eventos-partido">
          <h2 id="eventos-partido" className="mb-4 font-display text-xl font-medium text-pub-ink">
            Eventos del partido
          </h2>
          <PublicMatchEvents
            events={events}
            teams={teams}
            players={eventPlayers}
            homeTeamId={match.home_team_id}
            awayTeamId={match.away_team_id}
            leagueSlug={league.slug}
            matchId={match.id}
            isCompleted={match.status === "completed"}
          />
        </section>
      </section>
    </main>
  );
}
