import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText } from "lucide-react";
import { LoadErrorNotice } from "@/components/dashboard/load-error-notice";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  formatMatchCardDate,
  MATCH_CARD_ACTION_CLASS,
  MATCH_CARD_ACTIONS_CLASS,
  MatchTitle,
} from "@/components/matches/match-card-parts";
import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { RefereeAvailabilityManager } from "@/components/referees/referee-availability-manager";
import { RefereePayoutSummary } from "@/components/referees/referee-payout-summary";
import { LEAGUE_STATUS_LABELS } from "@/lib/labels/status-labels";
import { calculateRefereeEarnings } from "@/lib/referees/referee-fees";
import { createClient } from "@/lib/supabase/server";
import type {
  League,
  MatchOfficialRole,
  MatchStatus,
  RefereeAvailability,
} from "@/types/database";

type LeagueItem = Pick<League, "id" | "name" | "slug" | "status">;

interface AssignedMatchItem {
  id: string;
  leagueId: string;
  leagueName: string;
  leagueSlug: string;
  homeTeamName: string;
  awayTeamName: string;
  venueName: string | null;
  scheduledAt: string;
  status: MatchStatus;
  homeScore: number;
  awayScore: number;
  roundName: string | null;
  /** Función del usuario en el partido (match_officials; referee_id equivale a central). */
  role: MatchOfficialRole;
}

export default async function MatchesHubPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // 1. Fetch matches assigned to current user as head referee or match official
  const [
    { data: matchesAsHead, error: headError },
    { data: matchesAsOfficial, error: officialsError },
  ] = await Promise.all([
    supabase
      .from("matches")
      .select(
        "id, league_id, season_id, home_team_id, away_team_id, venue_id, scheduled_at, status, home_score, away_score, round_name"
      )
      .eq("referee_id", user.id),
    supabase
      .from("match_officials")
      .select("match_id, role")
      .eq("profile_id", user.id),
  ]);

  // Sin estas consultas no hay forma de distinguir "sin partidos" de un fallo.
  let assignedFailed = false;
  const reportError = (source: string, error: { code?: string; message: string } | null) => {
    if (!error) return;
    assignedFailed = true;
    console.error(`Partidos asignados: no se pudo cargar ${source}`, {
      code: error.code,
      message: error.message,
    });
  };
  reportError("los partidos como árbitro central", headError);
  reportError("las designaciones", officialsError);

  const roleByMatch = new Map<string, MatchOfficialRole>(
    (matchesAsOfficial ?? []).map((o) => [o.match_id, o.role as MatchOfficialRole])
  );
  const officialMatchIds = (matchesAsOfficial ?? []).map((o) => o.match_id);
  let additionalMatches: typeof matchesAsHead = [];
  if (officialMatchIds.length > 0) {
    const { data: moreMatches, error: moreError } = await supabase
      .from("matches")
      .select(
        "id, league_id, season_id, home_team_id, away_team_id, venue_id, scheduled_at, status, home_score, away_score, round_name"
      )
      .in("id", officialMatchIds);
    reportError("los partidos designados", moreError);
    additionalMatches = moreMatches ?? [];
  }

  // Combine and deduplicate
  const matchMap = new Map<string, NonNullable<typeof matchesAsHead>[number]>();
  for (const m of matchesAsHead ?? []) matchMap.set(m.id, m);
  for (const m of additionalMatches ?? []) matchMap.set(m.id, m);
  const assignedList = [...matchMap.values()].sort(
    (a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime()
  );

  let assignedMatches: AssignedMatchItem[] = [];
  if (assignedList.length > 0) {
    const leagueIds = [...new Set(assignedList.map((m) => m.league_id))];
    const teamIds = [
      ...new Set(assignedList.flatMap((m) => [m.home_team_id, m.away_team_id])),
    ];
    const venueIds = [
      ...new Set(
        assignedList
          .map((m) => m.venue_id)
          .filter((id): id is string => id !== null)
      ),
    ];

    const [
      { data: leaguesInfo },
      { data: teamsInfo },
      { data: venuesInfo },
    ] = await Promise.all([
      supabase.from("leagues").select("id, name, slug").in("id", leagueIds),
      supabase.from("teams").select("id, name").in("id", teamIds),
      venueIds.length > 0
        ? supabase.from("venues").select("id, name").in("id", venueIds)
        : Promise.resolve({ data: [] }),
    ]);

    const leagueMap = new Map((leaguesInfo ?? []).map((l) => [l.id, l]));
    const teamMap = new Map((teamsInfo ?? []).map((t) => [t.id, t.name]));
    const venueMap = new Map((venuesInfo ?? []).map((v) => [v.id, v.name]));

    assignedMatches = assignedList.map((m) => {
      const lg = leagueMap.get(m.league_id);
      return {
        id: m.id,
        leagueId: m.league_id,
        leagueName: lg?.name ?? "Liga",
        leagueSlug: lg?.slug ?? "",
        homeTeamName: teamMap.get(m.home_team_id) ?? "Equipo local",
        awayTeamName: teamMap.get(m.away_team_id) ?? "Equipo visitante",
        venueName: m.venue_id ? (venueMap.get(m.venue_id) ?? null) : null,
        scheduledAt: m.scheduled_at,
        status: m.status as MatchStatus,
        homeScore: m.home_score,
        awayScore: m.away_score,
        roundName: m.round_name,
        // matches.referee_id se mantiene sincronizado con el árbitro central
        // (trigger de match_officials), así que sin fila de oficial es central.
        role: roleByMatch.get(m.id) ?? "head_referee",
      };
    });
  }

  // 2. Fetch referee availability and leagues where user is referee or admin
  const { data: memberLeaguesData } = await supabase
    .from("league_members")
    .select("league_id, role")
    .eq("profile_id", user.id)
    .in("role", ["referee", "league_admin"]);

  const memberLeagues = memberLeaguesData ?? [];
  let userAvailabilities: RefereeAvailability[] = [];
  let refereeLeagues: { id: string; name: string }[] = [];

  if (memberLeagues.length > 0) {
    const lIds = memberLeagues.map((m) => m.league_id);
    const [{ data: refLgs }, { data: avails }] = await Promise.all([
      supabase.from("leagues").select("id, name").in("id", lIds),
      supabase
        .from("referee_availabilities")
        .select("id, profile_id, league_id, date, start_time, end_time, status, notes, created_at")
        .eq("profile_id", user.id)
        .order("date", { ascending: true }),
    ]);
    refereeLeagues = (refLgs ?? []) as { id: string; name: string }[];
    userAvailabilities = (avails ?? []) as RefereeAvailability[];
  }

  // 3. Fetch leagues catalog
  const { data, error } = await supabase
    .from("leagues")
    .select("id, name, slug, status")
    .order("created_at", { ascending: false });

  if (error) throw error;
  const leagues = (data ?? []) as LeagueItem[];

  const earningsSummary = calculateRefereeEarnings({
    assignments: assignedMatches.map((m) => ({
      matchId: m.id,
      roundName: m.roundName,
      scheduledAt: m.scheduledAt,
      status: m.status,
      role: m.role,
      homeTeamName: m.homeTeamName,
      awayTeamName: m.awayTeamName,
    })),
  });

  return (
    <section className="space-y-8">
      <PageHeader
        title="Partidos"
        description="Gestiona tus partidos asignados o navega por liga."
        backHref="/dashboard"
        backLabel="Panel"
      />

      {/* Sección Mis partidos asignados y liquidación arbitral */}
      {assignedFailed ? (
        <LoadErrorNotice title="No se pudieron cargar tus partidos asignados" />
      ) : assignedMatches.length > 0 ? (
        <div className="space-y-6">
          <RefereePayoutSummary summary={earningsSummary} />

          <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Mis partidos asignados
            </h2>
            <p className="text-sm text-gray-600">
              Partidos donde estás designado como árbitro oficial.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assignedMatches.map((m) => (
              <Card key={m.id} className="flex flex-col gap-1 pb-2 sm:pb-2">
                <div className="flow-root">
                  <div className="float-right ml-2">
                    <MatchStatusBadge status={m.status} />
                  </div>
                  <MatchTitle
                    homeTeamName={m.homeTeamName}
                    awayTeamName={m.awayTeamName}
                    status={m.status}
                    homeScore={m.homeScore}
                    awayScore={m.awayScore}
                  />
                </div>

                <p className="text-sm tabular-nums text-gray-600">
                  {m.roundName ? `${m.roundName} · ` : ""}
                  {formatMatchCardDate(m.scheduledAt)}
                </p>
                <p className="break-words text-sm text-gray-600">
                  {[m.leagueName, m.venueName || (m.status === "scheduled" ? "Sin sede asignada" : null)]
                    .filter(Boolean)
                    .join(" · ")}
                </p>

                <div className={`mt-auto ${MATCH_CARD_ACTIONS_CLASS}`}>
                  <TextLink
                    href={`/dashboard/leagues/${m.leagueSlug}/matches/${m.id}`}
                    className={MATCH_CARD_ACTION_CLASS}
                  >
                    Detalle
                  </TextLink>
                  {m.status !== "cancelled" ? (
                    <TextLink
                      href={`/dashboard/leagues/${m.leagueSlug}/matches/${m.id}/result`}
                      className={MATCH_CARD_ACTION_CLASS}
                    >
                      Resultado
                    </TextLink>
                  ) : null}
                  {m.status !== "cancelled" ? (
                    <TextLink
                      href={`/dashboard/leagues/${m.leagueSlug}/matches/${m.id}/events`}
                      className={MATCH_CARD_ACTION_CLASS}
                    >
                      Eventos
                    </TextLink>
                  ) : null}
                  <TextLink
                    href={`/dashboard/leagues/${m.leagueSlug}/matches/${m.id}/cedula`}
                    className={MATCH_CARD_ACTION_CLASS}
                  >
                    <FileText className="h-4 w-4" aria-hidden /> Cédula
                  </TextLink>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    ) : null}

      {/* Sección Disponibilidad arbitral (si es árbitro o admin de alguna liga) */}
      {refereeLeagues.length > 0 ? (
        <RefereeAvailabilityManager
          leagues={refereeLeagues}
          availabilities={userAvailabilities}
        />
      ) : null}

      {/* Sección Explorar por liga */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {assignedFailed || assignedMatches.length > 0 ? "Explorar por liga" : "Ligas disponibles"}
          </h2>
          <p className="text-sm text-gray-600">
            Selecciona una liga para gestionar o consultar sus partidos.
          </p>
        </div>

        {leagues.length === 0 ? (
          <EmptyState
            title="Sin ligas disponibles"
            description="Primero crea una liga para poder gestionar partidos."
            action={<TextLink href="/dashboard/leagues">Ir a Ligas</TextLink>}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {leagues.map((league) => (
              <Card key={league.id} className="flex flex-col justify-between">
                <CardHeader>
                  <CardTitle className="text-base">{league.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <StatusBadge
                    variant={league.status === "active" ? "success" : "neutral"}
                  >
                    {LEAGUE_STATUS_LABELS[league.status]}
                  </StatusBadge>
                  <div>
                    <Link
                      href={`/dashboard/leagues/${league.slug}/matches`}
                      className="inline-flex min-h-11 items-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
                    >
                      Ver partidos
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
