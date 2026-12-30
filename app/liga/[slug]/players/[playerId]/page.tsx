import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { PublicLeagueHeader } from "@/components/public/public-league-header";
import { PublicNav } from "@/components/public/public-nav";
import { PublicBreadcrumbs } from "@/components/public/public-breadcrumbs";
import { SocialShareButtons } from "@/components/social/social-share-buttons";
import { formatPlayerShareText } from "@/lib/social/share-formatter";
import { createPublicClient } from "@/lib/supabase/public";
import { getPublicLeagueBySlug } from "@/lib/leagues/get-public-league";
import type {
  MatchEvent,
  MatchEventType,
  Player,
  PlayerRegistrationStatus,
  PlayerStatus,
  PlayerTeamRegistration,
  Season,
  Team,
} from "@/types/database";
import type { StatusBadgeVariant } from "@/components/ui/status-badge";
import {
  PLAYER_REGISTRATION_STATUS_LABELS,
  PLAYER_STATUS_LABELS,
} from "@/lib/labels/status-labels";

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

  const { data: players } = await supabase
    .from("players")
    .select("id, league_id")
    .in("league_id", leagueIds)
    .limit(50);

  return (players ?? []).map((p) => ({
    slug: leagueMap.get(p.league_id) ?? "",
    playerId: p.id,
  }));
}

interface Props {
  params: Promise<{ slug: string; playerId: string }>;
}

type PlayerDetail = Pick<Player, "id" | "full_name" | "status" | "preferred_position" | "photo_url">;
type Registration = Pick<PlayerTeamRegistration, "id" | "team_id" | "season_id" | "status" | "jersey_number" | "registered_at">;
type TeamItem = Pick<Team, "id" | "name" | "slug">;
type SeasonItem = Pick<Season, "id" | "name">;
type EventItem = Pick<MatchEvent, "id" | "event_type" | "minute" | "notes" | "match_id">;

const PLAYER_STATUS_VARIANTS: Record<PlayerStatus, StatusBadgeVariant> = {
  active: "success",
  inactive: "neutral",
  injured: "danger",
  suspended: "warning",
  retired: "neutral",
};

const REGISTRATION_STATUS_VARIANTS: Record<PlayerRegistrationStatus, StatusBadgeVariant> = {
  active: "success",
  inactive: "neutral",
  released: "danger",
  transferred: "info",
};

const EVENT_LABELS: Record<MatchEventType, string> = {
  goal: "Gol",
  own_goal: "Autogol",
  assist: "Asistencia",
  yellow_card: "Tarjeta amarilla",
  red_card: "Tarjeta roja",
  substitution: "Sustitución",
  penalty_goal: "Gol de penal",
  penalty_miss: "Penal fallado",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, playerId } = await params;
  const league = await getPublicLeagueBySlug(slug);
  if (!league) return { title: "No encontrado | FutPro Manager" };

  const supabase = createPublicClient();
  const { data: player } = await supabase
    .from("players")
    .select("full_name")
    .eq("league_id", league.id)
    .eq("id", playerId)
    .maybeSingle();
  if (!player) return { title: "No encontrado | FutPro Manager" };
  const title = `${player.full_name} - ${league.name} | FutPro Manager`;
  const description = `Ficha pública de ${player.full_name} en la liga ${league.name}.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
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

export default async function PublicPlayerPage({ params }: Props) {
  const { slug, playerId } = await params;
  const league = await getPublicLeagueBySlug(slug);
  if (!league) notFound();

  const supabase = createPublicClient();

  const { data: playerData } = await supabase
    .from("players")
    .select("id, full_name, status, preferred_position, photo_url")
    .eq("league_id", league.id)
    .eq("id", playerId)
    .maybeSingle();
  if (!playerData) notFound();
  const player = playerData as PlayerDetail;

  const { data: regData } = await supabase
    .from("player_team_registrations")
    .select("id, team_id, season_id, status, jersey_number, registered_at")
    .eq("player_id", player.id)
    .order("registered_at", { ascending: false });
  const registrations = (regData ?? []) as Registration[];

  const teamIds = [...new Set(registrations.map((r) => r.team_id))];
  const seasonIds = [...new Set(registrations.map((r) => r.season_id))];

  const [teamsRes, seasonsRes, eventsRes, goalsRes] = await Promise.all([
    teamIds.length
      ? supabase.from("teams").select("id, name, slug").eq("league_id", league.id).in("id", teamIds)
      : Promise.resolve({ data: [], error: null }),
    seasonIds.length
      ? supabase.from("seasons").select("id, name").eq("league_id", league.id).in("id", seasonIds)
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from("match_events")
      .select("id, event_type, minute, notes, match_id")
      .eq("player_id", player.id)
      .order("minute", { ascending: false })
      .limit(20),
    // Conteo aparte: la lista de eventos está recortada a 20 y no sirve para sumar goles.
    supabase
      .from("match_events")
      .select("id", { count: "exact", head: true })
      .eq("player_id", player.id)
      .in("event_type", ["goal", "penalty_goal"]),
  ]);

  const teamsMap = new Map(((teamsRes.data ?? []) as TeamItem[]).map((t) => [t.id, t]));
  const seasonsMap = new Map(((seasonsRes.data ?? []) as SeasonItem[]).map((s) => [s.id, s]));
  const events = (eventsRes.data ?? []) as EventItem[];
  const activeRegistration = registrations.find((r) => r.status === "active");
  const currentTeamName = activeRegistration
    ? teamsMap.get(activeRegistration.team_id)?.name
    : undefined;

  const linkClass =
    "pub-focus inline-flex min-h-11 items-center rounded text-pub-ink transition-colors duration-150 hover:underline";

  return (
    <main className="w-full">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pb-0 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <PublicLeagueHeader league={league} />
        <PublicNav leagueSlug={league.slug} />
        <PublicBreadcrumbs
          items={[
            { label: league.name, href: `/liga/${league.slug}` },
            { label: "Jugador" },
            { label: player.full_name },
          ]}
        />

        {/* Perfil */}
        <section
          aria-label={`Jugador ${player.full_name}`}
          className="rounded-2xl border border-pub-line bg-pub-card p-5 sm:p-6"
        >
          <div className="flex items-center gap-4 sm:gap-5">
            {player.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={player.photo_url}
                alt={`Foto de ${player.full_name}`}
                className="h-16 w-16 shrink-0 rounded-xl border border-pub-line bg-pub-raised object-cover sm:h-20 sm:w-20"
              />
            ) : null}
            <div className="min-w-0">
              <h2 className="break-words font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
                {player.full_name}
              </h2>
              <dl className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-pub-soft">
                <div className="flex gap-1.5">
                  <dt className="text-pub-muted">Posición</dt>
                  <dd>{player.preferred_position ?? "No definida"}</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <dt className="text-pub-muted">Estado</dt>
                  <dd>
                    {/* Solo se avisa con insignia de lo distinto de activo. */}
                    {player.status === "active" ? (
                      PLAYER_STATUS_LABELS[player.status]
                    ) : (
                      <StatusBadge tone="inverse" variant={PLAYER_STATUS_VARIANTS[player.status]}>
                        {PLAYER_STATUS_LABELS[player.status]}
                      </StatusBadge>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-5 border-t border-pub-line pt-4">
            <SocialShareButtons
              variant="compact"
              className="-ml-3"
              title={`${player.full_name} · ${league.name}`}
              shareText={formatPlayerShareText({
                playerName: player.full_name,
                leagueName: league.name,
                teamName: currentTeamName,
                position: player.preferred_position,
                goals: goalsRes.count,
              })}
              imageUrl={`/liga/${league.slug}/players/${player.id}/opengraph-image`}
              downloadFilename={`jugador-${player.id}`}
            />
          </div>
        </section>

        {/* Registros */}
        <section aria-labelledby="historial-equipos">
          <h2 id="historial-equipos" className="mb-3 font-display text-xl font-medium text-pub-ink">
            Historial de equipos
          </h2>
          {registrations.length === 0 ? (
            <EmptyState
              tone="inverse"
              title="Sin registros"
              description="No hay registros de plantillas disponibles para este jugador."
            />
          ) : (
            <ul className="divide-y divide-pub-line rounded-xl border border-pub-line bg-pub-card">
              {registrations.map((r) => {
                const team = teamsMap.get(r.team_id);
                const season = seasonsMap.get(r.season_id);
                return (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
                    <div>
                      {team?.slug ? (
                        <Link href={`/liga/${league.slug}/teams/${team.slug}`} className={`${linkClass} font-medium`}>
                          {team.name}
                        </Link>
                      ) : (
                        <p className="py-3 font-medium text-pub-ink">{team?.name ?? "No disponible"}</p>
                      )}
                      <p className="-mt-2 pb-2 text-sm text-pub-soft">
                        {season?.name ?? "Temporada no disponible"}
                        {r.jersey_number != null ? (
                          <>
                            <span aria-hidden="true" className="text-pub-muted">
                              {" · "}
                            </span>
                            <span className="tabular-nums">#{r.jersey_number}</span>
                          </>
                        ) : null}
                      </p>
                    </div>
                    {r.status === "active" ? (
                      <span className="text-sm text-pub-soft">{PLAYER_REGISTRATION_STATUS_LABELS[r.status]}</span>
                    ) : (
                      <StatusBadge tone="inverse" variant={REGISTRATION_STATUS_VARIANTS[r.status]}>
                        {PLAYER_REGISTRATION_STATUS_LABELS[r.status]}
                      </StatusBadge>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Eventos */}
        <section aria-labelledby="eventos-jugador">
          <h2 id="eventos-jugador" className="mb-3 font-display text-xl font-medium text-pub-ink">
            Eventos recientes
          </h2>
          {events.length === 0 ? (
            <EmptyState
              tone="inverse"
              title="Sin eventos"
              description="No hay eventos disponibles para este jugador."
            />
          ) : (
            <ul className="divide-y divide-pub-line rounded-xl border border-pub-line bg-pub-card">
              {events.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-1 text-sm">
                  <span className="w-10 shrink-0 font-display text-base font-medium tabular-nums text-pub-soft">
                    {e.minute}&apos;
                  </span>
                  <span className="min-w-0 flex-1 text-pub-ink">
                    {EVENT_LABELS[e.event_type] ?? e.event_type}
                    {e.notes ? <span className="ml-1 text-pub-muted">· {e.notes}</span> : null}
                  </span>
                  <Link
                    href={`/liga/${league.slug}/matches/${e.match_id}`}
                    className="pub-focus inline-flex min-h-11 shrink-0 items-center rounded text-pub-soft transition-colors duration-150 hover:text-pub-ink hover:underline"
                  >
                    Ver partido
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </main>
  );
}
