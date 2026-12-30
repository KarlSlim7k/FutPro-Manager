import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Clock, FileText } from "lucide-react";
import { LoadErrorNotice } from "@/components/dashboard/load-error-notice";
import { UpdateMatchResultForm } from "@/components/matches/update-match-result-form";
import { isResultOverdue } from "@/components/matches/is-result-overdue";
import { MatchScore } from "@/components/matches/match-score";
import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { RefereeAssignmentCard, type OfficialItem } from "@/components/referees/referee-assignment-card";
import { RefereeAssignmentForm } from "@/components/referees/referee-assignment-form";
import { RefereeHistory, type RefereeHistoryEntry } from "@/components/referees/referee-history";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ExternalTextLink } from "@/components/ui/external-text-link";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";
import { MatchShareCard } from "@/components/social/match-share-card";
import { PlayerQrScanner } from "@/components/referees/player-qr-scanner";
import { createClient } from "@/lib/supabase/server";
import { getMexicoDay } from "@/lib/dates/mexico-time";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import { canOfficiateMatch } from "@/lib/permissions/match-permissions";
import type { League, Match, MatchOfficialRole, Season, Team, Venue } from "@/types/database";
import { formatInstant } from "@/lib/dates/format-panel-date";

type LeagueSummary = Pick<League, "id" | "name" | "slug">;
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
  | "referee_id"
>;
type SeasonSummary = Pick<Season, "id" | "name">;
type TeamSummary = Pick<Team, "id" | "name">;
type VenueSummary = Pick<
  Venue,
  "id" | "name" | "address" | "city" | "state" | "latitude" | "longitude"
>;

interface MatchDetailPageProps {
  params: Promise<{ slug: string; matchId: string }>;
}

function formatDateTime(value: string | null) {
  return formatInstant(value, { dateStyle: "full", timeStyle: "short" });
}

const actionClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-center text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2";
const primaryActionClass = `${actionClass} col-span-2 bg-emerald-700 text-white hover:bg-emerald-800`;
const secondaryActionClass = `${actionClass} border border-gray-300 bg-white text-gray-900 hover:border-gray-400 hover:bg-gray-50`;

function getVenueLocation(venue: VenueSummary) {
  return [venue.address, venue.city, venue.state].filter(Boolean).join(", ") || "Ubicación no definida";
}

export default async function MatchDetailPage({ params }: MatchDetailPageProps) {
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

  const permissions = await getLeaguePermissions({
    supabase,
    userId: user.id,
    leagueId: league.id,
  });
  const { data: matchData, error: matchError } = await supabase
    .from("matches")
    .select("id, league_id, season_id, home_team_id, away_team_id, venue_id, scheduled_at, status, home_score, away_score, round_name, created_at, referee_id")
    .eq("id", matchId)
    .eq("league_id", league.id)
    .maybeSingle();

  if (matchError) {
    throw matchError;
  }

  if (!matchData) {
    notFound();
  }

  const match = matchData as MatchDetail;

  const isAssignedReferee = match.referee_id === user.id;
  const canOfficiateThisMatch = canOfficiateMatch(permissions, user.id, match.referee_id, match.id);
  const isStaffForMatch = permissions.staffTeamIds.some(
    (teamId) => teamId === match.home_team_id || teamId === match.away_team_id
  );
  const canUpdateThisResult = permissions.canManageLeague || canOfficiateThisMatch;
  const canManageThisEvents =
    permissions.canManageLeague || canOfficiateThisMatch || isStaffForMatch;

  const [seasonResult, homeTeamResult, awayTeamResult, venueResult] = await Promise.all([
    supabase
      .from("seasons")
      .select("id, name")
      .eq("id", match.season_id)
      .eq("league_id", league.id)
      .maybeSingle(),
    supabase
      .from("teams")
      .select("id, name")
      .eq("id", match.home_team_id)
      .eq("league_id", league.id)
      .maybeSingle(),
    supabase
      .from("teams")
      .select("id, name")
      .eq("id", match.away_team_id)
      .eq("league_id", league.id)
      .maybeSingle(),
    match.venue_id
      ? supabase
          .from("venues")
          .select("id, name, address, city, state, latitude, longitude")
          .eq("id", match.venue_id)
          .eq("league_id", league.id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (seasonResult.error) throw seasonResult.error;
  if (homeTeamResult.error) throw homeTeamResult.error;
  if (awayTeamResult.error) throw awayTeamResult.error;
  if (venueResult.error) throw venueResult.error;

  const season = seasonResult.data as SeasonSummary | null;
  const homeTeam = homeTeamResult.data as TeamSummary | null;
  const awayTeam = awayTeamResult.data as TeamSummary | null;
  const venue = venueResult.data as VenueSummary | null;

  const hasVenueCoordinates =
    venue !== null && venue.latitude !== null && venue.longitude !== null;
  const googleMapsUrl = hasVenueCoordinates
    ? `https://www.google.com/maps?q=${venue.latitude},${venue.longitude}`
    : null;

  // Fetch officials from match_officials
  const { data: matchOfficialsData, error: officialsError } = await supabase
    .from("match_officials")
    .select("id, role, profile_id")
    .eq("match_id", match.id);

  if (officialsError) {
    console.error("Detalle de partido: no se pudo cargar el cuerpo arbitral", {
      code: officialsError.code,
      message: officialsError.message,
    });
  }

  const officialRows = matchOfficialsData ?? [];
  const officialProfileIds = [
    ...new Set([
      ...officialRows.map((o) => o.profile_id),
      ...(match.referee_id ? [match.referee_id] : []),
    ]),
  ];

  let refereeName: string | null = null;
  let officialProfilesMap = new Map<string, string>();
  if (officialProfileIds.length > 0) {
    const { data: offProfiles } = await supabase
      .from("profiles")
      .select("id, full_name, display_name")
      .in("id", officialProfileIds);

    if (offProfiles) {
      officialProfilesMap = new Map(
        offProfiles.map((p) => [
          p.id,
          p.display_name || p.full_name || `Usuario ${p.id.slice(0, 8)}...`,
        ])
      );
      if (match.referee_id) {
        refereeName = officialProfilesMap.get(match.referee_id) ?? null;
      }
    }
  }

  const officialsList: OfficialItem[] = officialRows.map((o) => ({
    role: o.role as MatchOfficialRole,
    profileId: o.profile_id,
    name: officialProfilesMap.get(o.profile_id) ?? null,
  }));

  if (officialsList.length === 0 && match.referee_id) {
    officialsList.push({
      role: "head_referee",
      profileId: match.referee_id,
      name: refereeName,
    });
  }

  const currentAssignments = {
    headRefereeId:
      officialRows.find((o) => o.role === "head_referee")?.profile_id ??
      match.referee_id ??
      null,
    firstAssistantId:
      officialRows.find((o) => o.role === "first_assistant")?.profile_id ?? null,
    secondAssistantId:
      officialRows.find((o) => o.role === "second_assistant")?.profile_id ?? null,
    fourthOfficialId:
      officialRows.find((o) => o.role === "fourth_official")?.profile_id ?? null,
  };

  const isAssignedOfficial =
    match.referee_id === user.id ||
    officialRows.some((o) => o.profile_id === user.id) ||
    permissions.assignedMatchIds.includes(match.id);

  // Fetch available referees for assignment form (only for users who can assign)
  let availableReferees: { id: string; name: string }[] = [];

  if (permissions.canAssignReferees) {
    const { data: refereeMembersData } = await supabase
      .from("league_members")
      .select("profile_id, role")
      .eq("league_id", league.id)
      .in("role", ["referee", "league_admin"]);

    const refereeMembers = refereeMembersData ?? [];

    if (refereeMembers.length > 0) {
      const refereeProfileIds = refereeMembers.map((m) => m.profile_id);
      // La disponibilidad se guarda por día de México, no por día UTC.
      const matchDate = match.scheduled_at
        ? (getMexicoDay(match.scheduled_at) ?? match.scheduled_at.slice(0, 10))
        : null;

      const [{ data: refereeProfiles }, { data: availabilitiesData }] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, display_name")
          .in("id", refereeProfileIds),
        matchDate
          ? supabase
              .from("referee_availabilities")
              .select("profile_id, status, notes")
              .eq("league_id", league.id)
              .eq("date", matchDate)
              .in("status", ["unavailable", "tentative"])
          : Promise.resolve({
              data: [] as { profile_id: string; status: string; notes: string | null }[],
            }),
      ]);

      const unavailMap = new Map((availabilitiesData ?? []).map((a) => [a.profile_id, a]));

      if (refereeProfiles) {
        availableReferees = refereeProfiles.map((p) => {
          const unavail = unavailMap.get(p.id);
          return {
            id: p.id,
            name: p.display_name || p.full_name || `Usuario ${p.id.slice(0, 8)}...`,
            isUnavailable: Boolean(unavail),
            availabilityNote:
              unavail?.notes || (unavail?.status === "tentative" ? "Tentativo / por confirmar" : null),
          };
        });
      }
    }
  }

  // Historial de arbitraje desde auditoría (solo si puede ver asignaciones)
  let refereeHistory: RefereeHistoryEntry[] = [];

  if (permissions.canViewRefereeAssignments) {
    const { data: historyData } = await supabase
      .from("audit_logs")
      .select("id, action, actor_id, metadata, created_at")
      .eq("league_id", league.id)
      .eq("entity_type", "match")
      .eq("entity_id", match.id)
      .in("action", [
        "match.referee_updated",
        "match.referee_removed",
        "match.officials_updated",
      ])
      .order("created_at", { ascending: false })
      .limit(20);

    const historyRows = historyData ?? [];
    if (historyRows.length > 0) {
      const nameIds = new Set<string>();
      for (const row of historyRows) {
        const meta = (row.metadata ?? {}) as Record<string, unknown>;
        if (typeof meta.previous_referee_id === "string") nameIds.add(meta.previous_referee_id);
        if (typeof meta.new_referee_id === "string") nameIds.add(meta.new_referee_id);
        if (typeof meta.head_referee_id === "string") nameIds.add(meta.head_referee_id);
        if (Array.isArray(meta.roles)) {
          for (const r of meta.roles) {
            if (
              r &&
              typeof r === "object" &&
              typeof (r as Record<string, unknown>).profile_id === "string"
            ) {
              nameIds.add((r as Record<string, unknown>).profile_id as string);
            }
          }
        }
        if (row.actor_id) nameIds.add(row.actor_id as string);
      }
      let namesMap = new Map<string, string>();
      if (nameIds.size > 0) {
        const { data: historyProfiles } = await supabase
          .from("profiles")
          .select("id, full_name, display_name")
          .in("id", [...nameIds]);
        if (historyProfiles) {
          namesMap = new Map(
            historyProfiles.map((p) => [
              p.id,
              p.display_name || p.full_name || `Usuario ${p.id.slice(0, 8)}...`,
            ])
          );
        }
      }
      refereeHistory = historyRows.map((row) => {
        const meta = (row.metadata ?? {}) as Record<string, unknown>;
        const prevId = typeof meta.previous_referee_id === "string" ? meta.previous_referee_id : null;
        const newId =
          typeof meta.new_referee_id === "string"
            ? meta.new_referee_id
            : typeof meta.head_referee_id === "string"
              ? meta.head_referee_id
              : null;
        let summary: string | null = null;
        if (row.action === "match.officials_updated") {
          const count = typeof meta.officials_count === "number" ? meta.officials_count : 0;
          const headName = newId ? namesMap.get(newId) : null;
          if (count === 0) {
            summary = "Se retiró todo el cuerpo arbitral";
          } else if (headName) {
            summary = `Cuerpo arbitral actualizado (${count} ${count === 1 ? "oficial" : "oficiales"}, Central: ${headName})`;
          } else {
            summary = `Cuerpo arbitral actualizado (${count} ${count === 1 ? "oficial" : "oficiales"})`;
          }
        }
        return {
          id: row.id as string,
          action: row.action as string,
          previousRefereeName: prevId ? (namesMap.get(prevId) ?? `Usuario ${prevId.slice(0, 8)}...`) : null,
          newRefereeName: newId ? (namesMap.get(newId) ?? `Usuario ${newId.slice(0, 8)}...`) : null,
          actorName: row.actor_id ? (namesMap.get(row.actor_id as string) ?? null) : null,
          createdAt: row.created_at as string,
          summary,
        };
      });
    }
  }

  return (
    <section className="space-y-6">
      <div className="space-y-4">
        <PageHeader
          backHref={`/dashboard/leagues/${league.slug}/matches`}
          backLabel="Volver a partidos"
          title="Detalle de partido"
          description={`${homeTeam?.name ?? "Equipo local"} vs ${awayTeam?.name ?? "Equipo visitante"}`}
        />

        {isResultOverdue(match.status, match.scheduled_at) ? (
          <p className="flex items-center gap-2 text-sm text-amber-800">
            <Clock className="h-4 w-4 shrink-0" aria-hidden />
            Falta capturar el resultado de este partido.
          </p>
        ) : null}

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          {match.status !== "cancelled" && canUpdateThisResult ? (
            <Link
              href={`/dashboard/leagues/${league.slug}/matches/${match.id}/result`}
              className={primaryActionClass}
            >
              Capturar resultado
            </Link>
          ) : null}
          {permissions.canManageMatches ? (
            <Link
              href={`/dashboard/leagues/${league.slug}/matches/${match.id}/edit`}
              className={secondaryActionClass}
            >
              Editar partido
            </Link>
          ) : null}
          {match.status !== "cancelled" && canManageThisEvents ? (
            <Link
              href={`/dashboard/leagues/${league.slug}/matches/${match.id}/events`}
              className={secondaryActionClass}
            >
              Eventos
            </Link>
          ) : null}
          <Link
            href={`/dashboard/leagues/${league.slug}/matches/${match.id}/cedula`}
            className={secondaryActionClass}
          >
            <FileText className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
            Cédula oficial
          </Link>
          <PlayerQrScanner className="h-auto w-full px-4 py-2 sm:min-h-11 sm:w-auto" />
        </div>

        {match.status === "cancelled" && canUpdateThisResult ? (
          <p className="text-sm text-gray-600">Resultado no disponible para partidos cancelados.</p>
        ) : null}
        {match.status === "cancelled" && canManageThisEvents ? (
          <p className="text-sm text-gray-600">Eventos no disponibles para partidos cancelados.</p>
        ) : null}
      </div>

      {isAssignedReferee ? (
        <Card className="border-blue-200 bg-blue-50/50">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                Árbitro oficial designado
              </span>
              <MatchStatusBadge status={match.status} />
            </div>
            <CardTitle className="text-base text-blue-950">
              Panel arbitral del encuentro
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-blue-900">
              Tienes la designación oficial para este partido. Puedes validar credenciales de jugadores con código QR, capturar el resultado técnico, registrar eventos disciplinarios e incidencias, y emitir la cédula oficial.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-sm">
              <PlayerQrScanner className="h-auto min-h-11 py-2" />
              {match.status !== "cancelled" ? (
                <TextLink
                  href={`/dashboard/leagues/${league.slug}/matches/${match.id}/result`}
                  className="min-h-11 sm:min-h-0"
                >
                  Capturar resultado
                </TextLink>
              ) : null}
              {match.status !== "cancelled" ? (
                <TextLink
                  href={`/dashboard/leagues/${league.slug}/matches/${match.id}/events`}
                  className="min-h-11 sm:min-h-0"
                >
                  Registrar eventos
                </TextLink>
              ) : null}
              <TextLink
                href={`/dashboard/leagues/${league.slug}/matches/${match.id}/cedula`}
                className="min-h-11 sm:min-h-0"
              >
                <FileText className="h-4 w-4" aria-hidden /> Cédula oficial
              </TextLink>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Información del encuentro</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Eyebrow>Liga</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{league.name}</p>
          </div>
          <div>
            <Eyebrow>Temporada</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{season?.name ?? "No disponible"}</p>
          </div>
          <div>
            <Eyebrow>Jornada / ronda</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{match.round_name || "No definida"}</p>
          </div>
          <div>
            <Eyebrow>Estado</Eyebrow>
            <p className="mt-1">
              <MatchStatusBadge status={match.status} />
            </p>
          </div>
          <div>
            <Eyebrow>Equipo local</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{homeTeam?.name ?? "No disponible"}</p>
          </div>
          <div>
            <Eyebrow>Equipo visitante</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{awayTeam?.name ?? "No disponible"}</p>
          </div>
          <div>
            <Eyebrow>Marcador actual</Eyebrow>
            <p className="mt-1">
              <MatchScore status={match.status} homeScore={match.home_score} awayScore={match.away_score} />
            </p>
          </div>
          <div>
            <Eyebrow>Fecha y hora programada</Eyebrow>
            <p className="mt-1 text-sm tabular-nums text-gray-900">{formatDateTime(match.scheduled_at)}</p>
          </div>
          <div className="sm:col-span-2">
            <Eyebrow>Sede / cancha</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{venue?.name ?? "Sin sede asignada"}</p>
            {venue ? <p className="mt-1 text-sm text-gray-600">{getVenueLocation(venue)}</p> : null}
            {googleMapsUrl ? (
              <ExternalTextLink
                href={googleMapsUrl}
                className="mt-2 min-h-11 sm:min-h-0"
              >
                Ver en Google Maps
              </ExternalTextLink>
            ) : null}
          </div>
          <div className="sm:col-span-2">
            <Eyebrow>Fecha de creación</Eyebrow>
            <p className="mt-1 text-sm tabular-nums text-gray-900">{formatDateTime(match.created_at)}</p>
          </div>
          <div className="sm:col-span-2 border-t border-gray-100 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <Eyebrow>Difusión y redes sociales</Eyebrow>
              <p className="mt-1 text-xs text-gray-600">
                Genera la tarjeta gráfica oficial en formato PNG o comparte el resultado directo a WhatsApp.
              </p>
            </div>
            <MatchShareCard
              leagueName={league.name}
              seasonName={season?.name}
              roundName={match.round_name}
              homeTeamName={homeTeam?.name ?? "Local"}
              awayTeamName={awayTeam?.name ?? "Visitante"}
              homeScore={match.home_score}
              awayScore={match.away_score}
              matchStatus={match.status}
              matchDate={formatDateTime(match.scheduled_at)}
              matchUrl={`/liga/${league.slug}/matches/${match.id}`}
            />
          </div>
        </CardContent>
      </Card>

      {permissions.canViewRefereeAssignments && officialsError ? (
        // Sin la tarjeta tampoco hay formulario: guardarlo vacío borraría designaciones.
        <LoadErrorNotice
          title="No se pudo cargar el cuerpo arbitral"
          description="Recarga la página antes de asignar o cambiar árbitros."
        />
      ) : permissions.canViewRefereeAssignments ? (
        <RefereeAssignmentCard
          officials={officialsList}
          currentUserId={user.id}
          refereeName={isAssignedOfficial ? `${refereeName ?? "Tú"} (Tú / Designado)` : refereeName}
          refereeId={match.referee_id}
          canAssign={permissions.canAssignReferees}
          assignmentForm={
            permissions.canAssignReferees ? (
              <RefereeAssignmentForm
                leagueSlug={league.slug}
                matchId={match.id}
                currentAssignments={currentAssignments}
                currentRefereeId={match.referee_id}
                availableReferees={availableReferees}
              />
            ) : null
          }
        />
      ) : null}

      {permissions.canViewRefereeAssignments ? <RefereeHistory entries={refereeHistory} /> : null}

      {match.status === "completed" && canUpdateThisResult ? (
        <Card>
          <CardHeader>
            <CardTitle>Ajuste administrativo de resultado y estado</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Usa este formulario para corregir marcador o cambiar el estado del partido
              finalizado (por ejemplo, volverlo a programado, en juego, pospuesto o cancelado).
            </p>
            <UpdateMatchResultForm
              leagueSlug={league.slug}
              matchId={match.id}
              initialHomeScore={match.home_score ?? 0}
              initialAwayScore={match.away_score ?? 0}
              initialStatus={match.status}
            />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Próximas fases</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-gray-600">
          <p>Captura de resultado: disponible.</p>
          <p>Eventos del partido: disponible.</p>
          <p>Alineaciones: módulo pendiente.</p>
          <p>Estadísticas: módulo pendiente.</p>
        </CardContent>
      </Card>
    </section>
  );
}
