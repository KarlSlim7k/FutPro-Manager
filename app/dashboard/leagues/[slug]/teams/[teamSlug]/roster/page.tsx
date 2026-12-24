import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronDown, QrCode } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Eyebrow } from "@/components/ui/eyebrow";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge, type StatusBadgeVariant } from "@/components/ui/status-badge";
import { TextLink } from "@/components/ui/text-link";
import { FormSectionCard } from "@/components/ui/form-section-card";
import { CreatePlayerRegistrationForm } from "@/components/registrations/create-player-registration-form";
import { RosterItemActions } from "@/components/registrations/roster-item-actions";
import { getLeaguePermissions, isTeamStaff } from "@/lib/permissions/league-permissions";
import { createClient } from "@/lib/supabase/server";
import type {
  League,
  Player,
  PlayerRegistrationStatus,
  PlayerStatus,
  PlayerTeamRegistration,
  Season,
  Team,
} from "@/types/database";
import { formatCalendarDay, formatInstant } from "@/lib/dates/format-panel-date";
import { formatCount } from "@/lib/labels/plural";
import {
  PLAYER_REGISTRATION_STATUS_LABELS,
  PLAYER_STATUS_LABELS,
} from "@/lib/labels/status-labels";

type LeagueSummary = Pick<League, "id" | "name" | "slug">;
type TeamSummary = Pick<Team, "id" | "name" | "slug" | "status">;
type SeasonItem = Pick<Season, "id" | "name" | "slug" | "status" | "start_date" | "end_date">;
type RegistrationItem = Pick<
  PlayerTeamRegistration,
  "id" | "player_id" | "season_id" | "jersey_number" | "status" | "registered_at" | "created_at"
>;
type PlayerItem = Pick<Player, "id" | "full_name" | "preferred_position" | "status" | "photo_url">;
type RosterRegistration = Pick<
  PlayerTeamRegistration,
  "id" | "jersey_number" | "status" | "registered_at"
> & {
  player: PlayerItem | null;
};

interface TeamRosterPageProps {
  params: Promise<{ slug: string; teamSlug: string }>;
  searchParams: Promise<{ seasonId?: string | string[] }>;
}

type BadgeStyle = {
  variant: StatusBadgeVariant;
  className?: string;
};

const registrationStatusStyles: Record<PlayerRegistrationStatus, BadgeStyle> = {
  active: { variant: "success" },
  inactive: { variant: "neutral", className: "bg-gray-200 text-gray-700" },
  released: { variant: "danger", className: "text-red-700" },
  transferred: { variant: "info", className: "text-blue-700" },
};

const playerStatusStyles: Record<Player["status"], BadgeStyle> = {
  active: { variant: "success" },
  inactive: { variant: "neutral", className: "bg-gray-200 text-gray-700" },
  injured: { variant: "danger" },
  suspended: { variant: "warning" },
  retired: { variant: "neutral", className: "bg-slate-200 text-slate-700" },
};

function formatDate(value: string) {
  return formatCalendarDay(value, { dateStyle: "medium" });
}

function formatRegistrationDate(value: string) {
  return formatInstant(value, { dateStyle: "medium" });
}

export default async function TeamRosterPage({ params, searchParams }: TeamRosterPageProps) {
  const { slug, teamSlug } = await params;
  const { seasonId: rawSeasonId } = await searchParams;
  const seasonId = Array.isArray(rawSeasonId) ? rawSeasonId[0] : rawSeasonId;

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

  const { data: teamData, error: teamError } = await supabase
    .from("teams")
    .select("id, name, slug, status")
    .eq("league_id", league.id)
    .eq("slug", teamSlug)
    .maybeSingle();

  if (teamError) {
    throw teamError;
  }

  if (!teamData) {
    notFound();
  }

  const team = teamData as TeamSummary;

  const permissions = await getLeaguePermissions({
    supabase,
    userId: user.id,
    leagueId: league.id,
  });
  const canManageRoster = isTeamStaff(permissions, team.id);

  const { data: seasonsData, error: seasonsError } = await supabase
    .from("seasons")
    .select("id, name, slug, status, start_date, end_date")
    .eq("league_id", league.id)
    .order("start_date", { ascending: false });

  if (seasonsError) {
    throw seasonsError;
  }

  const seasons = (seasonsData ?? []) as SeasonItem[];
  const selectedSeason =
    seasons.find((seasonItem) => seasonItem.id === seasonId) ??
    seasons[0] ??
    null;

  const rosterBasePath = `/dashboard/leagues/${league.slug}/teams/${team.slug}/roster`;
  const headerDescription = (
    <>
      Jugadores registrados de <span className="font-medium text-gray-900">{team.name}</span> en{" "}
      {league.name}, por temporada.
    </>
  );

  if (!selectedSeason) {
    return (
      <section className="space-y-6">
        <PageHeader
          backHref={`/dashboard/leagues/${league.slug}/teams/${team.slug}`}
          backLabel="Volver al detalle del equipo"
          title="Plantilla"
          description={headerDescription}
        />

        <EmptyState
          title="Sin temporadas registradas"
          description="Esta liga aún no tiene temporadas registradas. Crea una temporada antes de consultar plantillas."
          action={
            <TextLink href={`/dashboard/leagues/${league.slug}/seasons`}>
              Ir al módulo de temporadas
            </TextLink>
          }
        />
      </section>
    );
  }

  const { data: registrationsData, error: registrationsError } = await supabase
    .from("player_team_registrations")
    .select("id, player_id, season_id, jersey_number, status, registered_at, created_at")
    .eq("team_id", team.id)
    .eq("season_id", selectedSeason.id)
    .order("jersey_number", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (registrationsError) {
    throw registrationsError;
  }

  const registrations = (registrationsData ?? []) as RegistrationItem[];
  const playerIds = [...new Set(registrations.map((registration) => registration.player_id))];

  let players: PlayerItem[] = [];
  if (playerIds.length > 0) {
    const { data: playersData, error: playersError } = await supabase
      .from("players")
      .select("id, full_name, preferred_position, status, photo_url")
      .eq("league_id", league.id)
      .in("id", playerIds);

    if (playersError) {
      throw playersError;
    }

    players = (playersData ?? []) as PlayerItem[];
  }

  const playersById = new Map(players.map((player) => [player.id, player]));

  let availablePlayersForForm: Array<{ id: string; full_name: string; status: PlayerStatus }> = [];
  if (canManageRoster) {
    const { data: allLeaguePlayers } = await supabase
      .from("players")
      .select("id, full_name, status")
      .eq("league_id", league.id)
      .order("full_name", { ascending: true });
    const registeredIds = new Set(registrations.map((r) => r.player_id));
    availablePlayersForForm = ((allLeaguePlayers ?? []) as Array<{
      id: string;
      full_name: string;
      status: PlayerStatus;
    }>).filter((p) => !registeredIds.has(p.id));
  }

  const rosterRegistrations: RosterRegistration[] = registrations.map((registration) => ({
    id: registration.id,
    jersey_number: registration.jersey_number,
    status: registration.status,
    registered_at: registration.registered_at,
    player: playersById.get(registration.player_id) ?? null,
  }));

  // Piezas que comparten la lista móvil y la tabla
  const jersey = (registration: RosterRegistration) =>
    registration.jersey_number != null ? (
      <span className="shrink-0 tabular-nums text-gray-600">#{registration.jersey_number}</span>
    ) : null;

  const playerName = (registration: RosterRegistration) =>
    registration.player ? (
      <TextLink
        href={`/dashboard/leagues/${league.slug}/players/${registration.player.id}`}
        className="min-h-11 md:min-h-0"
      >
        {registration.player.full_name}
      </TextLink>
    ) : (
      <span>Jugador no disponible</span>
    );

  const registrationBadge = (registration: RosterRegistration) => (
    <StatusBadge
      variant={registrationStatusStyles[registration.status].variant}
      className={`shrink-0 whitespace-nowrap px-2.5 py-1 ${registrationStatusStyles[registration.status].className ?? ""}`}
    >
      {PLAYER_REGISTRATION_STATUS_LABELS[registration.status]}
    </StatusBadge>
  );

  const inactivePlayerBadge = ({ player }: RosterRegistration) =>
    player && player.status !== "active" ? (
      <p>
        <StatusBadge
          variant={playerStatusStyles[player.status].variant}
          className={`px-2.5 py-1 ${playerStatusStyles[player.status].className ?? ""}`}
        >
          Jugador: {PLAYER_STATUS_LABELS[player.status]}
        </StatusBadge>
      </p>
    ) : null;

  const credentialLink = (registration: RosterRegistration, label: string) => (
    <Link
      href={`/credencial/${registration.id}`}
      target="_blank"
      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition-colors duration-150 sm:h-9 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
    >
      <QrCode className="h-4 w-4 text-gray-500" aria-hidden />
      {label}
    </Link>
  );

  const rosterActions = (registration: RosterRegistration) => (
    <RosterItemActions
      leagueSlug={league.slug}
      teamSlug={team.slug}
      registrationId={registration.id}
      currentStatus={registration.status}
      currentJerseyNumber={registration.jersey_number}
    />
  );

  return (
    <section className="space-y-6">
      <PageHeader
        backHref={`/dashboard/leagues/${league.slug}/teams/${team.slug}`}
        backLabel="Volver al detalle del equipo"
        title="Plantilla"
        description={headerDescription}
        action={
          <TextLink href="/dashboard/ayuda/equipo-gestionar-roster" className="min-h-11 text-xs sm:min-h-0">
            Guía de plantilla
          </TextLink>
        }
      />

      <p className="text-sm tabular-nums text-gray-600">
        {selectedSeason.name} · {formatDate(selectedSeason.start_date)} –{" "}
        {formatDate(selectedSeason.end_date)} ·{" "}
        {formatCount(rosterRegistrations.length, "jugador", "jugadores")}
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Temporadas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-gray-600">Selecciona una temporada para ver la plantilla del equipo.</p>
          <div className="flex flex-wrap gap-2">
            {seasons.map((seasonItem) => {
              const isActiveSeason = seasonItem.id === selectedSeason.id;

              return (
                <Link
                  key={seasonItem.id}
                  href={`${rosterBasePath}?seasonId=${seasonItem.id}`}
                  className={`inline-flex min-h-11 items-center rounded-lg border px-3 py-1 text-sm font-medium transition-colors duration-150 sm:min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 ${
                    isActiveSeason
                      ? "border-emerald-700 bg-emerald-700 text-white"
                      : "border-gray-300 bg-white text-gray-700 hover:border-emerald-600 hover:text-emerald-700"
                  }`}
                >
                  {seasonItem.name}
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {canManageRoster ? (
        <FormSectionCard title="Inscribir jugador en plantilla">
          <CreatePlayerRegistrationForm
            leagueSlug={league.slug}
            teamSlug={team.slug}
            seasons={seasons.map((s) => ({
              id: s.id,
              name: s.name,
              slug: s.slug,
              status: s.status,
            }))}
            players={availablePlayersForForm}
          />
        </FormSectionCard>
      ) : (
        <Card>
          <CardContent className="py-6">
            <p className="text-sm text-gray-600">
              Tienes acceso de consulta a esta plantilla. La inscripción de jugadores está disponible para administradores y cuerpo técnico del equipo.
            </p>
          </CardContent>
        </Card>
      )}

      {rosterRegistrations.length === 0 ? (
        <EmptyState
          title="Sin jugadores registrados"
          description={
            <>
              <p>Este equipo aún no tiene jugadores registrados en la temporada seleccionada.</p>
              <p className="mt-2">Ve al módulo de jugadores para registrar jugadores en equipos y temporadas.</p>
            </>
          }
          action={
            <TextLink href={`/dashboard/leagues/${league.slug}/players`}>
              Ir al módulo de jugadores
            </TextLink>
          }
        />
      ) : (
        <Card className="border-0 bg-transparent p-0 shadow-none sm:p-0 md:border md:bg-white md:p-5 md:shadow-sm">
          <CardHeader>
            <CardTitle>Jugadores registrados</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 md:hidden">
              {rosterRegistrations.map((registration) => (
                <li
                  key={registration.id}
                  className="space-y-1 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="flex min-w-0 items-center gap-2 font-medium text-gray-900">
                      {jersey(registration)}
                      {playerName(registration)}
                    </p>
                    {registrationBadge(registration)}
                  </div>
                  <p className="text-xs">
                    {[
                      registration.player?.preferred_position,
                      formatRegistrationDate(registration.registered_at),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {inactivePlayerBadge(registration)}
                  {canManageRoster ? (
                    <details className="group">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium text-emerald-700 [&::-webkit-details-marker]:hidden">
                        Editar registro
                        <ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden />
                      </summary>
                      <div className="space-y-3 border-t border-gray-100 pt-3">
                        {rosterActions(registration)}
                        {credentialLink(registration, "Credencial QR")}
                      </div>
                    </details>
                  ) : (
                    <div className="pt-2">{credentialLink(registration, "Credencial QR")}</div>
                  )}
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto rounded-lg border border-gray-200 md:block">
              <table className="min-w-full divide-y divide-gray-200 bg-white text-sm">
                <thead className="bg-gray-50">
                  <tr className="text-left text-gray-600">
                    <th className="px-3 py-3">
                      <Eyebrow as="span">Jugador</Eyebrow>
                    </th>
                    <th className="px-3 py-3">
                      <Eyebrow as="span">Estado del registro</Eyebrow>
                    </th>
                    <th className="px-3 py-3">
                      <Eyebrow as="span">Fecha de registro</Eyebrow>
                    </th>
                    <th className="px-3 py-3">
                      <Eyebrow as="span">Credencial</Eyebrow>
                    </th>
                    {canManageRoster ? (
                      <th className="px-3 py-3">
                        <Eyebrow as="span">Acciones</Eyebrow>
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {rosterRegistrations.map((registration) => (
                    <tr key={registration.id}>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          {jersey(registration)}
                          {playerName(registration)}
                        </div>
                        {registration.player?.preferred_position ? (
                          <p className="text-xs text-gray-600">{registration.player.preferred_position}</p>
                        ) : null}
                      </td>
                      <td className="space-y-1 px-3 py-3">
                        {registrationBadge(registration)}
                        {inactivePlayerBadge(registration)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        {formatRegistrationDate(registration.registered_at)}
                      </td>
                      <td className="px-3 py-3">{credentialLink(registration, "QR")}</td>
                      {canManageRoster ? <td className="px-3 py-3">{rosterActions(registration)}</td> : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
