import { notFound, redirect } from "next/navigation";
import { Metadata } from "next";
import Link from "next/link";
import { Calendar } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge, type StatusBadgeVariant } from "@/components/ui/status-badge";
import { publicButtonClass } from "@/components/public/public-button";
import { PublicLeagueHeader } from "@/components/public/public-league-header";
import { PublicNav } from "@/components/public/public-nav";
import { PublicBreadcrumbs } from "@/components/public/public-breadcrumbs";
import { PublicMatchCard, PublicMatchList } from "@/components/public/public-match-card";
import { TeamCrest } from "@/components/public/team-crest";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { SocialShareButtons } from "@/components/social/social-share-buttons";
import { formatTeamShareText } from "@/lib/social/share-formatter";
import { createPublicClient } from "@/lib/supabase/public";
import { cn } from "@/lib/utils";
import { getPublicLeagueBySlug } from "@/lib/leagues/get-public-league";
import { formatInstantMedium } from "@/lib/dates/format-match-date";
import {
  PLAYER_REGISTRATION_STATUS_LABELS,
  PLAYER_STATUS_LABELS,
  TEAM_STATUS_LABELS,
} from "@/lib/labels/status-labels";
import type {
  League,
  Match,
  Player,
  PlayerRegistrationStatus,
  PlayerTeamRegistration,
  Season,
  Team,
} from "@/types/database";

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

  const { data: teams } = await supabase
    .from("teams")
    .select("slug, league_id")
    .in("league_id", leagueIds);

  return (teams ?? []).map((t) => ({
    slug: leagueMap.get(t.league_id) ?? "",
    teamSlug: t.slug,
  }));
}

type LeagueSummary = Pick<League, "id" | "name" | "slug" | "description" | "status" | "logo_url">;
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
type SeasonItem = Pick<Season, "id" | "name" | "slug" | "status" | "start_date" | "end_date">;
type RegistrationItem = Pick<
  PlayerTeamRegistration,
  "id" | "player_id" | "season_id" | "jersey_number" | "status" | "registered_at" | "created_at"
>;
type PlayerItem = Pick<Player, "id" | "full_name" | "preferred_position" | "status" | "photo_url">;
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
interface PublicTeamDetailPageProps {
  params: Promise<{ slug: string; teamSlug: string }>;
  searchParams: Promise<{ seasonId?: string | string[] }>;
}

// Solo se avisa con insignia de los estados distintos de activo.
const registrationStatusVariants: Record<PlayerRegistrationStatus, StatusBadgeVariant> = {
  active: "success",
  inactive: "neutral",
  released: "danger",
  transferred: "info",
};

const playerStatusVariants: Record<Player["status"], StatusBadgeVariant> = {
  active: "success",
  inactive: "neutral",
  injured: "danger",
  suspended: "warning",
  retired: "neutral",
};

function RegistrationStatus({ status }: { status: PlayerRegistrationStatus }) {
  if (status === "active") {
    return <span className="text-pub-soft">{PLAYER_REGISTRATION_STATUS_LABELS[status]}</span>;
  }
  return (
    <StatusBadge tone="inverse" variant={registrationStatusVariants[status]}>
      {PLAYER_REGISTRATION_STATUS_LABELS[status]}
    </StatusBadge>
  );
}

function PlayerStatus({ status }: { status: Player["status"] }) {
  if (status === "active") {
    return <span className="text-pub-soft">{PLAYER_STATUS_LABELS[status]}</span>;
  }
  return (
    <StatusBadge tone="inverse" variant={playerStatusVariants[status]}>
      {PLAYER_STATUS_LABELS[status]}
    </StatusBadge>
  );
}

const seasonChipClass = (isActive: boolean) =>
  cn(
    "pub-focus inline-flex min-h-11 items-center rounded-lg border px-3 text-sm transition-colors duration-150 sm:min-h-9",
    isActive
      ? "border-pub-accent bg-pub-raised font-medium text-pub-ink"
      : "border-pub-line text-pub-soft hover:bg-pub-line hover:text-pub-ink"
  );

const thClass = "px-4 py-3 font-medium";

export async function generateMetadata({ params }: PublicTeamDetailPageProps): Promise<Metadata> {
  const { slug, teamSlug } = await params;
  const leagueData = await getPublicLeagueBySlug(slug);

  if (!leagueData) {
    return { title: "Equipo no encontrado | FutPro Manager" };
  }

  const supabase = createPublicClient();
  const { data: teamData } = await supabase
    .from("teams")
    .select("name")
    .eq("league_id", leagueData.id)
    .eq("slug", teamSlug)
    .maybeSingle();

  if (!teamData) {
    return { title: "Equipo no encontrado | FutPro Manager" };
  }

  const title = `${teamData.name} - ${leagueData.name} | FutPro Manager`;
  const description = `Ficha pública del equipo ${teamData.name} en ${leagueData.name}.`;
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

export default async function PublicTeamDetailPage({ params, searchParams }: PublicTeamDetailPageProps) {
  const { slug, teamSlug } = await params;
  const { seasonId: rawSeasonId } = await searchParams;
  const seasonId = Array.isArray(rawSeasonId) ? rawSeasonId[0] : rawSeasonId;

  const league = await getPublicLeagueBySlug(slug);

  if (!league) {
    notFound();
  }

  const supabase = createPublicClient();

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

  const { data: seasonsData, error: seasonsError } = await supabase
    .from("seasons")
    .select("id, name, slug, status, start_date, end_date")
    .eq("league_id", league.id)
    .order("start_date", { ascending: false });

  if (seasonsError) {
    throw seasonsError;
  }

  const seasons = (seasonsData ?? []) as SeasonItem[];

  return (
    <main className="w-full">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pb-0 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <PublicLeagueHeader league={league} />
        <PublicNav leagueSlug={league.slug} />
        <PublicBreadcrumbs
          items={[
            { label: league.name, href: `/liga/${league.slug}` },
            { label: "Equipos", href: `/liga/${league.slug}/teams` },
            { label: team.name },
          ]}
        />

        <section aria-label={`Equipo ${team.name}`} className="rounded-2xl border border-pub-line bg-pub-card p-5 sm:p-6">
          <div className="flex items-center gap-4 sm:gap-5">
            <TeamCrest name={team.name} logoUrl={team.logo_url} size="xl" />
            <div className="min-w-0">
              <h2 className="break-words font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
                {team.name}
              </h2>
              <dl className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-pub-soft">
                <div className="flex gap-1.5">
                  <dt className="text-pub-muted">Estado</dt>
                  <dd>{TEAM_STATUS_LABELS[team.status]}</dd>
                </div>
                {team.founded_year ? (
                  <div className="flex gap-1.5">
                    <dt className="text-pub-muted">Año de fundación</dt>
                    <dd className="tabular-nums">{String(team.founded_year)}</dd>
                  </div>
                ) : null}
                {team.primary_color ? (
                  <div className="flex items-center gap-1.5">
                    <dt className="text-pub-muted">Color primario</dt>
                    <dd className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-4 w-4 rounded border border-pub-line-strong"
                        style={{ backgroundColor: team.primary_color }}
                      />
                      {team.primary_color}
                    </dd>
                  </div>
                ) : null}
                {team.secondary_color ? (
                  <div className="flex items-center gap-1.5">
                    <dt className="text-pub-muted">Color secundario</dt>
                    <dd className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-4 w-4 rounded border border-pub-line-strong"
                        style={{ backgroundColor: team.secondary_color }}
                      />
                      {team.secondary_color}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </div>

          {/* Seguir es la acción principal; el calendario, secundaria; compartir, discreta. */}
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-pub-line pt-5">
            <FavoriteButton
              team={{
                id: team.id,
                name: team.name,
                slug: team.slug,
                leagueSlug: league.slug,
                leagueName: league.name,
                logoUrl: team.logo_url,
              }}
            />
            <a
              href={`/liga/${league.slug}/teams/${team.slug}/calendar.ics`}
              download
              className={publicButtonClass({ variant: "secondary", size: "sm" })}
              title="Sincronizar calendario del equipo a tu teléfono (.ics)"
            >
              <Calendar className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              <span>Calendario (.ics)</span>
            </a>
            <SocialShareButtons
              variant="compact"
              className="-ml-3 sm:ml-auto"
              title={team.name}
              shareText={formatTeamShareText({
                teamName: team.name,
                leagueName: league.name,
              })}
              imageUrl={`/liga/${league.slug}/teams/${team.slug}/opengraph-image`}
              downloadFilename={`equipo-${team.slug}`}
            />
          </div>
        </section>

        {seasons.length === 0 ? (
          <EmptyState
            tone="inverse"
            title="Sin temporadas registradas"
            description="Esta liga aún no tiene temporadas registradas. La plantilla y los partidos del equipo estarán disponibles cuando existan temporadas."
          />
        ) : (
          <PublicTeamSeasonContent
            league={league}
            team={team}
            seasons={seasons}
            seasonId={seasonId}
            supabase={supabase}
          />
        )}
      </section>
    </main>
  );
}

async function PublicTeamSeasonContent({
  league,
  team,
  seasons,
  seasonId,
  supabase,
}: {
  league: LeagueSummary;
  team: TeamDetail;
  seasons: SeasonItem[];
  seasonId: string | undefined;
  supabase: ReturnType<typeof createPublicClient>;
}) {
  const fallbackSeason = seasons[0];

  if (seasonId) {
    const hasSeason = seasons.some((s) => s.id === seasonId);
    if (!hasSeason) {
      redirect(`/liga/${league.slug}/teams/${team.slug}?seasonId=${fallbackSeason.id}`);
    }
  }

  const selectedSeason = seasonId ? seasons.find((s) => s.id === seasonId)! : fallbackSeason;

  const [
    { data: registrationsData, error: registrationsError },
    { data: matchesData, error: matchesError },
    { data: teamsData, error: teamsError },
    { data: venuesData, error: venuesError },
  ] = await Promise.all([
    supabase
      .from("player_team_registrations")
      .select("id, player_id, season_id, jersey_number, status, registered_at, created_at")
      .eq("team_id", team.id)
      .eq("season_id", selectedSeason.id)
      .order("jersey_number", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("matches")
      .select(
        "id, season_id, home_team_id, away_team_id, venue_id, scheduled_at, status, home_score, away_score, round_name"
      )
      .eq("league_id", league.id)
      .eq("season_id", selectedSeason.id)
      .or(`home_team_id.eq.${team.id},away_team_id.eq.${team.id}`)
      .order("scheduled_at", { ascending: true }),
    supabase.from("teams").select("id, name, logo_url").eq("league_id", league.id).order("name", { ascending: true }),
    supabase.from("venues").select("id, name").eq("league_id", league.id).order("name", { ascending: true }),
  ]);

  if (registrationsError) throw registrationsError;
  if (matchesError) throw matchesError;
  if (teamsError) throw teamsError;
  if (venuesError) throw venuesError;

  const registrations = (registrationsData ?? []) as RegistrationItem[];
  const playerIds = [...new Set(registrations.map((r) => r.player_id))];

  let players: PlayerItem[] = [];
  if (playerIds.length > 0) {
    const { data: playersData, error: playersError } = await supabase
      .from("players")
      .select("id, full_name, preferred_position, status, photo_url")
      .eq("league_id", league.id)
      .in("id", playerIds);

    if (playersError) throw playersError;
    players = (playersData ?? []) as PlayerItem[];
  }

  const playersById = new Map(players.map((p) => [p.id, p]));

  const rosterRegistrations = registrations.map((registration) => ({
    id: registration.id,
    jersey_number: registration.jersey_number,
    status: registration.status,
    registered_at: registration.registered_at,
    player: playersById.get(registration.player_id) ?? null,
  }));

  const matches = (matchesData ?? []) as MatchListItem[];
  const teamsMap = new Map(
    (teamsData ?? []).map((t) => [t.id, { name: t.name, logo_url: t.logo_url ?? null }])
  );
  const venuesMap = new Map((venuesData ?? []).map((v) => [v.id, v.name]));

  return (
    <>
      {seasons.length > 1 ? (
        <nav aria-label="Temporadas del equipo" className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm text-pub-muted">Temporada</span>
          {seasons.map((seasonItem) => {
            const isActive = seasonItem.id === selectedSeason.id;
            return (
              <Link
                key={seasonItem.id}
                href={`/liga/${league.slug}/teams/${team.slug}?seasonId=${seasonItem.id}`}
                aria-current={isActive ? "true" : undefined}
                className={seasonChipClass(isActive)}
              >
                {seasonItem.name}
              </Link>
            );
          })}
        </nav>
      ) : null}

      <section aria-labelledby="plantilla-equipo">
        <div className="mb-3">
          <h2 id="plantilla-equipo" className="font-display text-xl font-medium text-pub-ink">
            Plantilla
          </h2>
          <p className="mt-1 text-sm text-pub-soft">
            {rosterRegistrations.length > 0 ? (
              <>
                <span className="tabular-nums">
                  {rosterRegistrations.length}{" "}
                  {rosterRegistrations.length === 1 ? "jugador registrado" : "jugadores registrados"}
                </span>
                <span aria-hidden="true" className="text-pub-muted">
                  {" · "}
                </span>
              </>
            ) : null}
            {selectedSeason.name}
          </p>
        </div>

        {rosterRegistrations.length === 0 ? (
          <EmptyState
            tone="inverse"
            title="Plantilla no disponible"
            description="Aún no se cuenta con el registro de jugadores de este equipo en la temporada seleccionada."
          />
        ) : (
          <>
            <ul className="divide-y divide-pub-line rounded-xl border border-pub-line bg-pub-card md:hidden">
              {rosterRegistrations.map((registration) => (
                <li key={registration.id} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {registration.player ? (
                        <Link
                          href={`/liga/${league.slug}/players/${registration.player.id}`}
                          className="pub-focus inline-flex min-h-11 items-center rounded font-medium text-pub-ink hover:underline"
                        >
                          {registration.player.full_name}
                        </Link>
                      ) : (
                        <p className="py-3 font-medium text-pub-ink">Jugador no disponible</p>
                      )}
                      <p className="text-sm text-pub-soft">
                        <span className="tabular-nums">
                          {registration.jersey_number != null ? `#${registration.jersey_number}` : "Sin número"}
                        </span>
                        <span aria-hidden="true" className="text-pub-muted">
                          {" · "}
                        </span>
                        {registration.player?.preferred_position || "Posición no definida"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1 pt-3 text-sm">
                      {registration.status !== "active" ? (
                        <RegistrationStatus status={registration.status} />
                      ) : null}
                      {registration.player && registration.player.status !== "active" ? (
                        <PlayerStatus status={registration.player.status} />
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-pub-muted">
                    Registrado el {formatInstantMedium(registration.registered_at)}
                  </p>
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto rounded-xl border border-pub-line bg-pub-card md:block">
              <table className="min-w-full text-sm text-pub-soft">
                <thead>
                  <tr className="border-b border-pub-line text-left text-pub-muted">
                    <th scope="col" className={thClass}>Jugador</th>
                    <th scope="col" className={thClass}>Número</th>
                    <th scope="col" className={thClass}>Estado registro</th>
                    <th scope="col" className={thClass}>Fecha registro</th>
                    <th scope="col" className={thClass}>Posición</th>
                    <th scope="col" className={thClass}>Estado jugador</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pub-line">
                  {rosterRegistrations.map((registration) => (
                    <tr key={registration.id}>
                      <td className="px-4 py-3 font-medium text-pub-ink">
                        {registration.player ? (
                          <Link
                            href={`/liga/${league.slug}/players/${registration.player.id}`}
                            className="pub-focus rounded hover:underline"
                          >
                            {registration.player.full_name}
                          </Link>
                        ) : (
                          "No disponible"
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {registration.jersey_number ?? "Sin número"}
                      </td>
                      <td className="px-4 py-3">
                        <RegistrationStatus status={registration.status} />
                      </td>
                      <td className="px-4 py-3 tabular-nums text-pub-muted">
                        {formatInstantMedium(registration.registered_at)}
                      </td>
                      <td className="px-4 py-3">
                        {registration.player?.preferred_position || "No definida"}
                      </td>
                      <td className="px-4 py-3">
                        {registration.player ? (
                          <PlayerStatus status={registration.player.status} />
                        ) : (
                          "No disponible"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section aria-labelledby="partidos-equipo">
        <h2 id="partidos-equipo" className="mb-3 font-display text-xl font-medium text-pub-ink">
          Partidos del equipo
        </h2>
        {matches.length === 0 ? (
          <EmptyState
            tone="inverse"
            title="Sin partidos programados"
            description="Este equipo aún no tiene partidos en la temporada seleccionada."
          />
        ) : (
          <PublicMatchList>
            {matches.map((match) => (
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
                detailHref={`/liga/${league.slug}/matches/${match.id}`}
              />
            ))}
          </PublicMatchList>
        )}
      </section>
    </>
  );
}
