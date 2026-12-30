import { notFound } from "next/navigation";
import { Metadata } from "next";
import { Calendar } from "lucide-react";
import { MatchSeasonSelector } from "@/components/matches/match-season-selector";
import { PublicButton, publicButtonClass } from "@/components/public/public-button";
import { PublicMatchCard, PublicMatchList } from "@/components/public/public-match-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PublicLeagueHeader } from "@/components/public/public-league-header";
import { PublicNav } from "@/components/public/public-nav";
import { SocialShareButtons } from "@/components/social/social-share-buttons";
import { formatMatchesShareText } from "@/lib/social/share-formatter";
import { createPublicClient } from "@/lib/supabase/public";
import { getPublicLeagueBySlug } from "@/lib/leagues/get-public-league";
import type { Match, Season, Team, Venue } from "@/types/database";

export const revalidate = 60;

type SeasonOption = Pick<Season, "id" | "name" | "start_date">;
type TeamOption = Pick<Team, "id" | "name" | "logo_url">;
type VenueOption = Pick<Venue, "id" | "name">;
type MatchListItem = Pick<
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

interface LeagueMatchesPublicPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ seasonId?: string | string[]; status?: string | string[]; teamId?: string | string[]; round?: string | string[] }>;
}

export async function generateMetadata({ params }: LeagueMatchesPublicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicLeagueBySlug(slug);

  if (!data) {
    return { title: "Liga no encontrada | FutPro Manager" };
  }

  const title = `Partidos - ${data.name} | FutPro Manager`;
  const description = `Calendario y resultados públicos de ${data.name}.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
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

export default async function LeagueMatchesPublicPage({ params, searchParams }: LeagueMatchesPublicPageProps) {
  const { slug } = await params;
  const { seasonId: rawSeasonId, status: rawStatus, teamId: rawTeamId, round: rawRound } = await searchParams;
  const seasonId = Array.isArray(rawSeasonId) ? rawSeasonId[0] : rawSeasonId;
  const statusFilter = Array.isArray(rawStatus) ? rawStatus[0] : rawStatus;
  const teamIdFilter = Array.isArray(rawTeamId) ? rawTeamId[0] : rawTeamId;
  const roundFilter = Array.isArray(rawRound) ? rawRound[0] : rawRound;

  const league = await getPublicLeagueBySlug(slug);

  if (!league) {
    notFound();
  }

  const supabase = createPublicClient();

  const [
    { data: seasonsData, error: seasonsError },
    { data: teamsData, error: teamsError },
    { data: venuesData, error: venuesError },
  ] = await Promise.all([
    supabase
      .from("seasons")
      .select("id, name, start_date")
      .eq("league_id", league.id)
      .order("start_date", { ascending: false }),
    supabase
      .from("teams")
      .select("id, name, logo_url")
      .eq("league_id", league.id)
      .order("name", { ascending: true }),
    supabase.from("venues").select("id, name").eq("league_id", league.id).order("name", { ascending: true }),
  ]);

  if (seasonsError) throw seasonsError;
  if (teamsError) throw teamsError;
  if (venuesError) throw venuesError;

  const seasons = (seasonsData ?? []) as SeasonOption[];
  const teams = (teamsData ?? []) as TeamOption[];
  const venues = (venuesData ?? []) as VenueOption[];

  const selectedSeason = seasons.find((season) => season.id === seasonId) ?? seasons[0] ?? null;

  if (!selectedSeason) {
    return (
      <main className="w-full">
        <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pb-0 pt-6 sm:px-6 sm:pt-8 lg:px-8">
          <PublicLeagueHeader league={league} />
          <PublicNav leagueSlug={league.slug} />
          <EmptyState
            tone="inverse"
            title="Sin temporadas registradas"
            description="Esta liga aún no tiene temporadas registradas. Los partidos estarán disponibles cuando existan temporadas."
          />
        </section>
      </main>
    );
  }

  const validTeamId = teamIdFilter && teams.some((t) => t.id === teamIdFilter) ? teamIdFilter : null;
  const validRound = roundFilter ? roundFilter.trim() : "";

  let matchesQuery = supabase
    .from("matches")
    .select("id, season_id, home_team_id, away_team_id, venue_id, scheduled_at, status, home_score, away_score, round_name")
    .eq("league_id", league.id)
    .eq("season_id", selectedSeason.id);

  if (statusFilter && ["scheduled", "in_progress", "completed", "postponed", "cancelled"].includes(statusFilter)) {
    matchesQuery = matchesQuery.eq("status", statusFilter);
  }
  if (validTeamId) {
    matchesQuery = matchesQuery.or(`home_team_id.eq.${validTeamId},away_team_id.eq.${validTeamId}`);
  }
  if (validRound) {
    matchesQuery = matchesQuery.eq("round_name", validRound);
  }

  const [
    { data: matchesData, error: matchesError },
    { data: roundsData },
  ] = await Promise.all([
    matchesQuery.order("scheduled_at", { ascending: true }),
    supabase
      .from("matches")
      .select("round_name")
      .eq("league_id", league.id)
      .eq("season_id", selectedSeason.id)
      .not("round_name", "is", null),
  ]);

  if (matchesError) {
    throw matchesError;
  }

  const matches = (matchesData ?? []) as MatchListItem[];
  const compareRoundNames = (a: string | null, b: string | null) => {
    if (a === b) return 0;
    if (!a) return 1;
    if (!b) return -1;
    const numA = /^jornada\s+(\d+)/i.exec(a);
    const numB = /^jornada\s+(\d+)/i.exec(b);
    if (numA && numB) {
      const diff = Number(numA[1]) - Number(numB[1]);
      if (diff !== 0) return diff;
    } else if (numA) {
      return -1;
    } else if (numB) {
      return 1;
    }
    return a.localeCompare(b, "es", { numeric: true, sensitivity: "base" });
  };
  const availableRounds = (
    [...new Set((roundsData ?? []).map((m) => m.round_name).filter(Boolean))] as string[]
  ).sort(compareRoundNames);

  const teamsMap = new Map(teams.map((team) => [team.id, team]));
  const venuesMap = new Map(venues.map((venue) => [venue.id, venue.name]));

  // Las filas se agrupan por jornada: el nombre va una vez, como encabezado del grupo.
  const groups: { name: string | null; items: MatchListItem[] }[] = [];
  for (const match of matches) {
    const key = match.round_name?.trim() || null;
    let group = groups.find((g) => g.name === key);
    if (!group) {
      group = { name: key, items: [] };
      groups.push(group);
    }
    group.items.push(match);
  }
  groups.sort((a, b) => compareRoundNames(a.name, b.name));

  const hasActiveFilters = Boolean(validTeamId || validRound);
  const clearHref = `/liga/${league.slug}/matches?seasonId=${selectedSeason.id}`;
  const selectClass =
    "pub-focus mt-1 min-h-11 w-full rounded-lg border border-pub-line-strong bg-pub-raised px-3 text-sm text-pub-ink sm:min-h-9";

  return (
    <main className="w-full">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pb-0 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <PublicLeagueHeader league={league} />
        <PublicNav leagueSlug={league.slug} />

        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <div>
              <h2 className="font-display text-2xl font-medium text-pub-ink">Calendario y resultados</h2>
              <p className="mt-1 text-sm text-pub-soft">
                {selectedSeason.name}
                <span aria-hidden="true" className="text-pub-muted">
                  {" · "}
                </span>
                <span className="tabular-nums">
                  {matches.length} {matches.length === 1 ? "partido" : "partidos"}
                </span>
              </p>
            </div>
            <a
              href={`/liga/${league.slug}/calendar.ics?seasonId=${selectedSeason.id}`}
              download
              className={publicButtonClass({ variant: "secondary", size: "sm" })}
              title="Sincronizar partidos con tu app de calendario favorita"
            >
              <Calendar className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              <span>Descargar calendario (.ics)</span>
            </a>
          </div>

          <SocialShareButtons
            variant="compact"
            className="-ml-3"
            title={`Partidos · ${league.name}`}
            shareText={formatMatchesShareText({
              leagueName: league.name,
              roundName: validRound || null,
            })}
            imageUrl={`/liga/${league.slug}/matches/opengraph-image`}
            downloadFilename={`partidos-${league.slug}`}
          />

          {seasons.length > 1 ? (
            <MatchSeasonSelector
              leagueSlug={league.slug}
              seasons={seasons.map((season) => ({ id: season.id, name: season.name }))}
              selectedSeasonId={selectedSeason.id}
              basePath="/liga"
            />
          ) : null}

          <form
            method="get"
            className="flex flex-wrap items-end gap-3 border-y border-pub-line py-3"
          >
            <input type="hidden" name="seasonId" value={selectedSeason.id} />
            <div className="w-full sm:w-56">
              <label htmlFor="team-filter" className="text-sm text-pub-soft">
                Equipo
              </label>
              <select
                id="team-filter"
                name="teamId"
                defaultValue={validTeamId ?? ""}
                className={selectClass}
              >
                <option value="">Todos los equipos</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-full sm:w-56">
              <label htmlFor="round-filter" className="text-sm text-pub-soft">
                Jornada
              </label>
              <select
                id="round-filter"
                name="round"
                defaultValue={validRound}
                className={selectClass}
              >
                <option value="">Todas las jornadas</option>
                {availableRounds.map((round) => (
                  <option key={round} value={round}>
                    {round}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <PublicButton type="submit" size="sm">
                Aplicar filtros
              </PublicButton>
              <PublicButton href={clearHref} variant="ghost" size="sm">
                Limpiar
              </PublicButton>
            </div>
          </form>
        </div>

        {matches.length === 0 ? (
          <EmptyState
            tone="inverse"
            title="Sin partidos programados"
            description={
              hasActiveFilters
                ? "No hay partidos con los filtros elegidos. Prueba con otro equipo o jornada."
                : "Aún no hay partidos para la temporada seleccionada."
            }
            action={
              hasActiveFilters ? (
                <PublicButton href={clearHref} variant="secondary" size="sm">
                  Limpiar filtros
                </PublicButton>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-6">
            {groups.map((group, index) => {
              const headingId = `jornada-${index}`;
              return (
                <section key={group.name ?? "sin-jornada"} aria-labelledby={headingId}>
                  <h3 id={headingId} className="mb-2 font-display text-lg font-medium text-pub-ink">
                    {group.name ?? "Sin jornada"}
                  </h3>
                  <PublicMatchList>
                    {group.items.map((match) => (
                      <PublicMatchCard
                        key={match.id}
                        homeTeamName={teamsMap.get(match.home_team_id)?.name ?? "Equipo local"}
                        awayTeamName={teamsMap.get(match.away_team_id)?.name ?? "Equipo visitante"}
                        homeTeamLogo={teamsMap.get(match.home_team_id)?.logo_url ?? null}
                        awayTeamLogo={teamsMap.get(match.away_team_id)?.logo_url ?? null}
                        venueName={match.venue_id ? (venuesMap.get(match.venue_id) ?? null) : null}
                        scheduledAt={match.scheduled_at}
                        status={match.status}
                        homeScore={match.home_score}
                        awayScore={match.away_score}
                        roundName={match.round_name}
                        showRound={false}
                        detailHref={`/liga/${league.slug}/matches/${match.id}`}
                      />
                    ))}
                  </PublicMatchList>
                </section>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
