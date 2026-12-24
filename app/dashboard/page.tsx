import { PageHeader } from "@/components/ui/page-header";
import {
  AssignedMatchesCard,
  type AssignedMatchItem,
} from "@/components/dashboard/assigned-matches-card";
import { DashboardTrendsChart } from "@/components/dashboard/dashboard-trends-chart";
import { MyTeamsCard, type MyTeamItem } from "@/components/dashboard/my-teams-card";
import { PendingResultsBlock } from "@/components/dashboard/pending-results-block";
import { RecentActivityCard } from "@/components/dashboard/recent-activity-card";
import { StatsStrip, type StatItem } from "@/components/dashboard/stats-strip";
import { UpcomingMatchesCard } from "@/components/dashboard/upcoming-matches-card";
import {
  ASSIGNED_MATCHES_LIMIT,
  selectAssignedMatches,
} from "@/lib/dashboard/assigned-matches";
import { summarizeCompetition, type CompetitionMatchRow } from "@/lib/dashboard/competition";
import { overdueCutoffIso, pendingResultsScope } from "@/lib/dashboard/pending-results";
import { createClient } from "@/lib/supabase/server";
import type { MatchStatus } from "@/types/database";

const MATCHES_FOR_TOTALS = 1000;
const PENDING_ROWS = 50;

type Supabase = Awaited<ReturnType<typeof createClient>>;
type QueryError = { code?: string; message?: string } | null;

// Registra solo el contexto y el código/mensaje del error; nunca datos de usuarios.
function logLoadError(scope: string, error: QueryError) {
  if (!error) return;
  console.error(`[dashboard] ${scope}`, { code: error.code, message: error.message });
}

// Un conteo que falló es desconocido (null), no cero.
function toCount(count: number | null, error: QueryError): number | null {
  return error || count === null ? null : count;
}

/** Cifras, partidos y tarjetas que no dependen de quién mira. */
async function loadOverview(supabase: Supabase, now: Date) {
  const nowIso = now.toISOString();
  const [leagues, teams, players, upcoming, matches, yellow, red] = await Promise.all([
    supabase.from("leagues").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("teams").select("id", { count: "exact", head: true }),
    supabase.from("players").select("id", { count: "exact", head: true }),
    supabase
      .from("matches")
      .select("id, scheduled_at, home_team_id, away_team_id, leagues(name)", { count: "exact" })
      .eq("status", "scheduled")
      .gte("scheduled_at", nowIso)
      .order("scheduled_at", { ascending: true })
      .limit(5),
    supabase
      .from("matches")
      .select(
        "league_id, season_id, status, home_score, away_score, round_name, scheduled_at, leagues(name), seasons(name)",
        { count: "exact" }
      )
      .order("scheduled_at", { ascending: false })
      .limit(MATCHES_FOR_TOTALS),
    supabase
      .from("match_events")
      .select("id", { count: "exact", head: true })
      .eq("event_type", "yellow_card"),
    supabase
      .from("match_events")
      .select("id", { count: "exact", head: true })
      .eq("event_type", "red_card"),
  ]);

  logLoadError("conteo de ligas activas", leagues.error);
  logLoadError("conteo de equipos", teams.error);
  logLoadError("conteo de jugadores", players.error);
  logLoadError("próximos partidos", upcoming.error);
  logLoadError("partidos para tendencias", matches.error);
  logLoadError("tarjetas amarillas", yellow.error);
  logLoadError("tarjetas rojas", red.error);

  return { leagues, teams, players, upcoming, matches, yellow, red };
}

/** Rol, actividad, equipos y partidos propios del usuario. */
async function loadPersonal(supabase: Supabase, userId: string, now: Date) {
  const assignedQuery = () =>
    supabase
      .from("matches")
      .select("id, scheduled_at, status, home_team_id, away_team_id, round_name, leagues(name, slug)")
      .eq("referee_id", userId);
  const cutoff = overdueCutoffIso(now);
  const [profile, adminMemberships, audit, teamMembers, current, past] = await Promise.all([
    supabase.from("profiles").select("global_role").eq("id", userId).maybeSingle(),
    supabase
      .from("league_members")
      .select("league_id")
      .eq("profile_id", userId)
      .eq("role", "league_admin"),
    supabase
      .from("audit_logs")
      .select("id, action, created_at, league_id")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("team_members")
      .select("team_id, role, teams(id, name, slug, leagues(slug))")
      .eq("profile_id", userId),
    assignedQuery()
      .gte("scheduled_at", cutoff)
      .order("scheduled_at", { ascending: true })
      .limit(ASSIGNED_MATCHES_LIMIT),
    assignedQuery()
      .lt("scheduled_at", cutoff)
      .order("scheduled_at", { ascending: false })
      .limit(ASSIGNED_MATCHES_LIMIT),
  ]);
  const assigned = {
    data: selectAssignedMatches([...(current.data ?? []), ...(past.data ?? [])], now),
    error: current.error ?? past.error,
  };

  logLoadError("perfil del usuario", profile.error);
  logLoadError("ligas que administra el usuario", adminMemberships.error);
  logLoadError("actividad reciente", audit.error);
  logLoadError("equipos del usuario", teamMembers.error);
  logLoadError("partidos asignados al usuario", assigned.error);

  return { profile, adminMemberships, audit, teamMembers, assigned };
}

/** Partidos sin resultado que el usuario puede capturar. */
async function loadPendingResults(
  supabase: Supabase,
  now: Date,
  viewer: { userId: string; isSuperAdmin: boolean; adminLeagueIds: string[] }
) {
  const scope = pendingResultsScope(viewer);
  let query = supabase
    .from("matches")
    .select("id, scheduled_at, round_name, home_team_id, away_team_id, leagues(name, slug)", {
      count: "exact",
    })
    .eq("status", "scheduled")
    .lt("scheduled_at", overdueCutoffIso(now));
  if (scope.kind === "referee") query = query.eq("referee_id", viewer.userId);
  if (scope.kind === "referee-or-leagues") query = query.or(scope.filter);

  const result = await query.order("scheduled_at", { ascending: true }).limit(PENDING_ROWS);
  logLoadError("partidos sin resultado", result.error);
  return result;
}

/** Conteos globales que solo ve el super admin (con RLS mediante). */
async function loadPlatformCounts(supabase: Supabase, now: Date) {
  const nowIso = now.toISOString();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const [users, leagues, recent, recentCompleted] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("leagues").select("id", { count: "exact", head: true }),
    supabase
      .from("matches")
      .select("id", { count: "exact", head: true })
      .gte("scheduled_at", sevenDaysAgo)
      .lte("scheduled_at", nowIso),
    supabase
      .from("matches")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed")
      .gte("scheduled_at", sevenDaysAgo)
      .lte("scheduled_at", nowIso),
  ]);

  logLoadError("métricas de plataforma: usuarios", users.error);
  logLoadError("métricas de plataforma: ligas", leagues.error);
  logLoadError("métricas de plataforma: partidos de 7 días", recent.error);
  logLoadError("métricas de plataforma: finalizados de 7 días", recentCompleted.error);

  return {
    users: toCount(users.count, users.error),
    leagues: toCount(leagues.count, leagues.error),
    recent: toCount(recent.count, recent.error),
    recentCompleted: toCount(recentCompleted.count, recentCompleted.error),
  };
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const now = new Date();

  const [overview, personal] = await Promise.all([
    loadOverview(supabase, now),
    user ? loadPersonal(supabase, user.id, now) : null,
  ]);

  const isSuperAdmin = personal?.profile.data?.global_role === "super_admin";
  const adminLeagueIds = (personal?.adminMemberships.data ?? []).map((m) => m.league_id as string);

  const [pending, platform] = await Promise.all([
    user ? loadPendingResults(supabase, now, { userId: user.id, isSuperAdmin, adminLeagueIds }) : null,
    isSuperAdmin ? loadPlatformCounts(supabase, now) : null,
  ]);

  // Si no se pudo saber qué ligas administra, tampoco se puede afirmar que no hay pendientes.
  const pendingFailed = Boolean(
    pending?.error ||
      personal?.profile.error ||
      (!isSuperAdmin && personal?.adminMemberships.error)
  );

  const upcomingRows = overview.upcoming.data ?? [];
  const pendingRows = pending?.data ?? [];
  const assignedRows = personal?.assigned.data ?? [];
  const audits = personal?.audit.data ?? [];

  const teamIds = [
    ...new Set(
      [...upcomingRows, ...pendingRows, ...assignedRows].flatMap((m) => [
        m.home_team_id as string,
        m.away_team_id as string,
      ])
    ),
  ];
  const auditLeagueIds = [
    ...new Set(audits.map((a) => a.league_id as string | null).filter((id) => id !== null)),
  ];

  const [teamNamesResult, auditLeaguesResult] = await Promise.all([
    teamIds.length > 0 ? supabase.from("teams").select("id, name").in("id", teamIds) : null,
    auditLeagueIds.length > 0
      ? supabase.from("leagues").select("id, name").in("id", auditLeagueIds)
      : null,
  ]);
  logLoadError("nombres de equipos", teamNamesResult?.error ?? null);
  logLoadError("ligas de la actividad reciente", auditLeaguesResult?.error ?? null);

  const teamNames = new Map((teamNamesResult?.data ?? []).map((t) => [t.id, t.name as string]));
  const auditLeagueNames = new Map(
    (auditLeaguesResult?.data ?? []).map((l) => [l.id, l.name as string])
  );
  const namesFailed = Boolean(teamNamesResult?.error);
  const homeName = (id: string) => teamNames.get(id) ?? "Local";
  const awayName = (id: string) => teamNames.get(id) ?? "Visitante";
  const leagueOf = (relation: unknown) => relation as { name: string; slug?: string } | null;

  const activeLeagues = toCount(overview.leagues.count, overview.leagues.error);
  const stats: StatItem[] = [
    {
      label: "Ligas activas",
      value: activeLeagues,
      context: platform
        ? platform.leagues === null
          ? "No se pudo cargar el total"
          : `de ${platform.leagues.toLocaleString("es-MX")} en total`
        : undefined,
      href: platform ? "/dashboard/leagues/admin" : undefined,
    },
    {
      label: "Equipos",
      value: toCount(overview.teams.count, overview.teams.error),
      href: platform ? "/dashboard/teams" : undefined,
    },
    {
      label: "Jugadores",
      value: toCount(overview.players.count, overview.players.error),
      href: platform ? "/dashboard/players" : undefined,
    },
    {
      label: "Partidos próximos",
      value: toCount(overview.upcoming.count, overview.upcoming.error),
    },
  ];
  if (platform) {
    stats.push(
      { label: "Usuarios", value: platform.users, href: "/dashboard/users" },
      {
        label: "Partidos, últimos 7 días",
        value: platform.recent,
        context:
          platform.recentCompleted === null
            ? "No se pudieron cargar los resultados"
            : `${platform.recentCompleted.toLocaleString("es-MX")} con resultado`,
        href: "/dashboard/matches",
      }
    );
  }

  const competitionRows: CompetitionMatchRow[] = (overview.matches.data ?? []).map((m) => ({
    league_id: m.league_id,
    season_id: m.season_id,
    status: m.status,
    home_score: m.home_score,
    away_score: m.away_score,
    round_name: m.round_name,
    scheduled_at: m.scheduled_at,
    leagueName: leagueOf(m.leagues)?.name ?? "Liga",
    seasonName: (m.seasons as unknown as { name: string } | null)?.name ?? null,
  }));
  const summary = overview.matches.error ? null : summarizeCompetition(competitionRows, now);
  const truncated = (overview.matches.count ?? 0) > competitionRows.length;

  const userTeams: MyTeamItem[] = (personal?.teamMembers.data ?? []).map((m) => {
    const team = m.teams as unknown as {
      name: string;
      slug: string;
      leagues: { slug: string } | null;
    } | null;
    return {
      id: m.team_id,
      name: team?.name ?? "Equipo",
      slug: team?.slug ?? "",
      role: m.role as string,
      leagueSlug: team?.leagues?.slug ?? "",
    };
  });

  const assignedMatches: AssignedMatchItem[] = assignedRows.map((m) => ({
    id: m.id,
    leagueName: leagueOf(m.leagues)?.name ?? "Liga",
    leagueSlug: leagueOf(m.leagues)?.slug ?? "",
    homeTeamName: homeName(m.home_team_id),
    awayTeamName: awayName(m.away_team_id),
    scheduledAt: m.scheduled_at,
    status: m.status as MatchStatus,
    roundName: m.round_name,
  }));

  const userTeamsFailed = Boolean(personal?.teamMembers.error);
  const assignedFailed = Boolean(personal?.assigned.error);

  return (
    <section className="space-y-6">
      <PageHeader title="Panel de control" />

      <PendingResultsBlock
        matches={pendingRows.map((m) => ({
          id: m.id,
          homeTeamName: homeName(m.home_team_id),
          awayTeamName: awayName(m.away_team_id),
          leagueName: leagueOf(m.leagues)?.name ?? "Liga",
          leagueSlug: leagueOf(m.leagues)?.slug ?? "",
          roundName: m.round_name,
          scheduledAt: m.scheduled_at,
        }))}
        total={pending?.count ?? pendingRows.length}
        failed={pendingFailed}
        namesFailed={namesFailed}
      />

      <StatsStrip items={stats} />

      <DashboardTrendsChart
        summary={summary}
        truncated={truncated}
        yellowCards={toCount(overview.yellow.count, overview.yellow.error)}
        redCards={toCount(overview.red.count, overview.red.error)}
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <UpcomingMatchesCard
          matches={upcomingRows.map((m) => ({
            id: m.id,
            homeTeamName: homeName(m.home_team_id),
            awayTeamName: awayName(m.away_team_id),
            leagueName: leagueOf(m.leagues)?.name ?? "",
            scheduledAt: m.scheduled_at,
          }))}
          failed={Boolean(overview.upcoming.error)}
          namesFailed={namesFailed}
        />

        <RecentActivityCard
          activity={audits.map((a) => ({
            id: a.id as string,
            action: a.action as string,
            createdAt: a.created_at as string,
            leagueName: a.league_id ? (auditLeagueNames.get(a.league_id) ?? null) : null,
          }))}
          failed={Boolean(personal?.audit.error)}
          showAuditLink={isSuperAdmin}
        />

        {userTeams.length > 0 || userTeamsFailed ? (
          <MyTeamsCard teams={userTeams} failed={userTeamsFailed} className="lg:col-span-2" />
        ) : null}

        {assignedMatches.length > 0 || assignedFailed ? (
          <AssignedMatchesCard
            matches={assignedMatches}
            failed={assignedFailed}
            className="lg:col-span-2"
          />
        ) : null}
      </div>
    </section>
  );
}
