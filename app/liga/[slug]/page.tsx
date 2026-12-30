import { notFound } from "next/navigation";
import { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";

import { ChalkLine } from "@/components/public/chalk-line";
import { PublicLeagueHeader } from "@/components/public/public-league-header";
import { PublicNav } from "@/components/public/public-nav";
import { PublicMatchCard, PublicMatchList } from "@/components/public/public-match-card";
import { TeamCrest } from "@/components/public/team-crest";
import { createPublicClient } from "@/lib/supabase/public";
import { getPublicLeagueBySlug } from "@/lib/leagues/get-public-league";
import { getSeasonTopScorer } from "@/lib/stats/get-season-top-scorer";
import type { TopScorerItem } from "@/lib/stats/get-season-stats";
import { SEASON_STATUS_LABELS } from "@/lib/labels/status-labels";
import type { Match, SeasonStatus, Standing } from "@/types/database";

export const revalidate = 60;

export async function generateStaticParams() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("leagues")
    .select("slug")
    .eq("is_public", true)
    .eq("status", "active");

  return (data ?? []).map((league) => ({
    slug: league.slug,
  }));
}

// Margen de 12 h: cubre el desfase horario actual y los partidos pendientes de captura.
const UPCOMING_GRACE_MS = 12 * 60 * 60 * 1000;

function getUpcomingCutoff(): string {
  return new Date(Date.now() - UPCOMING_GRACE_MS).toISOString();
}

const sectionLinkClass =
  "pub-focus inline-flex min-h-11 items-center gap-1 rounded-lg text-sm text-pub-soft transition-colors duration-150 hover:text-pub-ink sm:min-h-9";

const cardClass = "rounded-2xl border border-pub-line bg-pub-card p-5 sm:p-6";

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

interface LeaguePublicPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: LeaguePublicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicLeagueBySlug(slug);

  if (!data) {
    return { title: "Liga no encontrada | FutPro Manager" };
  }

  const title = `${data.name} | FutPro Manager`;
  const description =
    data.description ?? `Resultados, tabla de posiciones y partidos de ${data.name}.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      locale: "es_MX",
      siteName: "FutPro Manager",
      images: [{ url: "/og/futpro-manager.jpg", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary",
      title,
      description,
      images: ["/og/futpro-manager.jpg"],
    },
  };
}

export default async function LeaguePublicPage({
  params,
}: LeaguePublicPageProps) {
  const { slug } = await params;
  const league = await getPublicLeagueBySlug(slug);

  if (!league) {
    notFound();
  }

  const supabase = createPublicClient();

  const [
    { data: seasonsData },
    { count: teamCount },
    { count: matchCount },
    { data: allTeamsData },
    { data: allVenuesData },
  ] = await Promise.all([
    supabase
      .from("seasons")
      .select("id, name, status, start_date, end_date")
      .eq("league_id", league.id)
      .order("start_date", { ascending: false })
      .limit(1),
    supabase
      .from("teams")
      .select("id", { count: "exact", head: true })
      .eq("league_id", league.id)
      .neq("status", "archived"),
    supabase
      .from("matches")
      .select("id, status, scheduled_at", { count: "exact", head: true })
      .eq("league_id", league.id),
    supabase
      .from("teams")
      .select("id, name, slug, logo_url")
      .eq("league_id", league.id),
    supabase.from("venues").select("id, name").eq("league_id", league.id),
  ]);

  const latestSeason = seasonsData?.[0] ?? null;
  const resolvedTeamCount = teamCount ?? 0;
  const resolvedMatchCount = matchCount ?? 0;

  const teamsMap = new Map(
    (allTeamsData ?? []).map((t) => [
      t.id,
      { name: t.name, slug: t.slug, logo_url: t.logo_url ?? null },
    ])
  );
  const venuesMap = new Map((allVenuesData ?? []).map((v) => [v.id, v.name]));

  // If there's an active/latest season, fetch upcoming matches, recent results, standings and top scorer
  let upcomingMatches: Match[] = [];
  let recentResults: Match[] = [];
  let topStandings: Standing[] = [];
  let topScorer: TopScorerItem | null = null;

  if (latestSeason) {
    const upcomingCutoff = getUpcomingCutoff();

    const [
      { data: upcomingData },
      { data: recentData },
      { data: standingsData },
      stats,
    ] = await Promise.all([
      supabase
        .from("matches")
        .select(
          "id, league_id, season_id, home_team_id, away_team_id, venue_id, scheduled_at, status, home_score, away_score, round_name, created_at, updated_at"
        )
        .eq("league_id", league.id)
        .eq("season_id", latestSeason.id)
        .or(
          `status.eq.in_progress,and(status.eq.scheduled,or(scheduled_at.gte.${upcomingCutoff},scheduled_at.is.null))`
        )
        .order("scheduled_at", { ascending: true })
        .limit(4),
      supabase
        .from("matches")
        .select(
          "id, league_id, season_id, home_team_id, away_team_id, venue_id, scheduled_at, status, home_score, away_score, round_name, created_at, updated_at"
        )
        .eq("league_id", league.id)
        .eq("season_id", latestSeason.id)
        .eq("status", "completed")
        .order("scheduled_at", { ascending: false, nullsFirst: false })
        .limit(4),
      supabase
        .from("standings")
        .select(
          "id, league_id, season_id, team_id, played, won, drawn, lost, goals_for, goals_against, goal_difference, points, updated_at"
        )
        .eq("league_id", league.id)
        .eq("season_id", latestSeason.id)
        .order("points", { ascending: false })
        .order("goal_difference", { ascending: false })
        .order("goals_for", { ascending: false, nullsFirst: false })
        .limit(4),
      getSeasonTopScorer({
        supabase,
        leagueId: league.id,
        seasonId: latestSeason.id,
      }),
    ]);

    upcomingMatches = (upcomingData ?? []) as Match[];
    recentResults = (recentData ?? []) as Match[];
    topStandings = (standingsData ?? []) as Standing[];
    topScorer = stats;
  }

  const hasUpcoming = upcomingMatches.length > 0;
  const hasResults = recentResults.length > 0;
  const matchColumns = hasUpcoming && hasResults ? "lg:grid-cols-2" : "";

  // Si todos los partidos de una lista son de la misma jornada, se nombra una vez
  // junto al título en vez de repetirla en cada fila.
  const sharedRound = (list: Match[]) => {
    const rounds = new Set(list.map((m) => m.round_name?.trim() || ""));
    return rounds.size === 1 && list[0]?.round_name ? list[0].round_name : null;
  };
  const upcomingRound = sharedRound(upcomingMatches);
  const resultsRound = sharedRound(recentResults);
  const anyStandingLogo = topStandings.some((row) => teamsMap.get(row.team_id)?.logo_url);
  const hasMissingBreakdown = topStandings.some(
    (row) => row.won === null || row.drawn === null || row.lost === null
  );

  const matchRow = (m: Match, showRound: boolean) => (
    <PublicMatchCard
      key={m.id}
      homeTeamName={teamsMap.get(m.home_team_id)?.name ?? "Equipo local"}
      awayTeamName={teamsMap.get(m.away_team_id)?.name ?? "Equipo visitante"}
      homeTeamLogo={teamsMap.get(m.home_team_id)?.logo_url ?? null}
      awayTeamLogo={teamsMap.get(m.away_team_id)?.logo_url ?? null}
      venueName={m.venue_id ? venuesMap.get(m.venue_id) ?? null : null}
      scheduledAt={m.scheduled_at}
      status={m.status}
      homeScore={m.home_score}
      awayScore={m.away_score}
      roundName={m.round_name}
      showRound={showRound}
      detailHref={`/liga/${league.slug}/matches/${m.id}`}
    />
  );

  return (
    <main className="w-full">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pb-0 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <PublicLeagueHeader league={league} />
        <PublicNav leagueSlug={league.slug} />

        {/* Datos de la liga en una sola línea */}
        <ul className="-mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-pub-soft">
          <li>
            <span className="font-medium text-pub-ink">
              {latestSeason ? latestSeason.name : "Sin temporada"}
            </span>{" "}
            {latestSeason ? SEASON_STATUS_LABELS[latestSeason.status as SeasonStatus] : "Inactivo"}
          </li>
          <li aria-hidden="true" className="hidden text-pub-muted sm:list-item sm:list-none">
            ·
          </li>
          <li className="tabular-nums">
            {plural(resolvedTeamCount, "equipo registrado", "equipos registrados")}
          </li>
          <li aria-hidden="true" className="hidden text-pub-muted sm:list-item sm:list-none">
            ·
          </li>
          <li className="tabular-nums">
            {plural(resolvedMatchCount, "partido en calendario", "partidos en calendario")}
          </li>
        </ul>

        {latestSeason ? (
          <>
            {/* Clasificación: el momento principal de la página */}
            <section aria-labelledby="resumen-clasificacion">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
                <h2
                  id="resumen-clasificacion"
                  className="font-display text-2xl font-medium text-pub-ink"
                >
                  Clasificación
                </h2>
                <Link href={`/liga/${league.slug}/standings`} className={sectionLinkClass}>
                  Ver tabla completa <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                </Link>
              </div>
              {topStandings.length === 0 ? (
                <EmptyState
                  tone="inverse"
                  title="Sin tabla de posiciones"
                  description="Aún no hay tabla calculada para esta temporada."
                />
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-pub-line bg-pub-card px-4 sm:px-6">
                  <table className="w-full text-sm tabular-nums">
                    <thead>
                      <tr className="border-b border-pub-line text-left text-xs font-medium text-pub-muted">
                        <th scope="col" className="w-8 py-3 pr-2 font-medium">
                          #
                        </th>
                        <th scope="col" className="py-3 pr-2 font-medium">
                          Equipo
                        </th>
                        <th scope="col" className="px-2 py-3 text-center font-medium">
                          PJ
                        </th>
                        <th scope="col" className="hidden px-2 py-3 text-center font-medium sm:table-cell">
                          G
                        </th>
                        <th scope="col" className="hidden px-2 py-3 text-center font-medium sm:table-cell">
                          E
                        </th>
                        <th scope="col" className="hidden px-2 py-3 text-center font-medium sm:table-cell">
                          P
                        </th>
                        <th scope="col" className="px-2 py-3 text-center font-medium">
                          DG
                        </th>
                        <th scope="col" className="py-3 pl-2 text-center font-medium text-pub-ink">
                          Pts
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-pub-line">
                      {topStandings.map((row, idx) => {
                        const team = teamsMap.get(row.team_id);
                        const teamName = team?.name ?? "Equipo";
                        return (
                          <tr key={row.id} className="text-pub-soft">
                            <td className="py-2 pr-2 font-display text-base text-pub-muted">{idx + 1}</td>
                            <td className="py-2 pr-2">
                              <div className="flex min-w-0 items-center gap-3">
                                {anyStandingLogo ? <TeamCrest name={teamName} logoUrl={team?.logo_url} size="sm" /> : null}
                                {team?.slug ? (
                                  <Link
                                    href={`/liga/${league.slug}/teams/${team.slug}`}
                                    className="pub-focus inline-flex min-h-11 items-center rounded font-medium text-pub-ink hover:underline"
                                  >
                                    {teamName}
                                  </Link>
                                ) : (
                                  <span className="font-medium text-pub-ink">{teamName}</span>
                                )}
                              </div>
                            </td>
                            <td className="px-2 py-2 text-center">{row.played}</td>
                            <td className="hidden px-2 py-2 text-center sm:table-cell">{row.won ?? "—"}</td>
                            <td className="hidden px-2 py-2 text-center sm:table-cell">{row.drawn ?? "—"}</td>
                            <td className="hidden px-2 py-2 text-center sm:table-cell">{row.lost ?? "—"}</td>
                            <td className="px-2 py-2 text-center">
                              {row.goal_difference > 0 ? `+${row.goal_difference}` : row.goal_difference}
                            </td>
                            <td
                              className={`py-2 pl-2 text-center font-display text-lg font-semibold tabular-nums ${
                                idx === 0 ? "text-pub-accent" : "text-pub-ink"
                              }`}
                            >
                              {row.points}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {hasMissingBreakdown ? (
                    <p className="border-t border-pub-line py-2.5 text-xs text-pub-muted">
                      Desglose G/E/P no disponible en la tabla oficial publicada por la liga.
                    </p>
                  ) : null}
                </div>
              )}
            </section>

            <ChalkLine className="my-2" />

            {/* Partidos: próximos y resultados */}
            {hasUpcoming ? null : (
              <section
                aria-labelledby="resumen-proximos"
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-2xl border border-pub-line bg-pub-card px-5 py-3 sm:px-6"
              >
                <div className="min-w-0">
                  <h2 id="resumen-proximos" className="font-display text-lg font-medium text-pub-ink">
                    Próximos partidos
                  </h2>
                  <p className="text-sm text-pub-soft">No hay partidos programados próximamente.</p>
                </div>
                <Link href={`/liga/${league.slug}/matches`} className={sectionLinkClass}>
                  Ver calendario <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                </Link>
              </section>
            )}

            {hasUpcoming || hasResults ? (
              <div className={`grid items-start gap-6 ${matchColumns}`}>
                {hasUpcoming ? (
                  <section aria-labelledby="resumen-proximos">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
                      <h2 id="resumen-proximos" className="font-display text-xl font-medium text-pub-ink">
                        Próximos partidos
                        {upcomingRound ? (
                          <span className="ml-3 font-sans text-sm font-normal text-pub-muted">{upcomingRound}</span>
                        ) : null}
                      </h2>
                      <Link href={`/liga/${league.slug}/matches`} className={sectionLinkClass}>
                        Ver calendario <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                      </Link>
                    </div>
                    <PublicMatchList>{upcomingMatches.map((m) => matchRow(m, !upcomingRound))}</PublicMatchList>
                  </section>
                ) : null}

                {hasResults ? (
                  <section aria-labelledby="resumen-resultados">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
                      <h2 id="resumen-resultados" className="font-display text-xl font-medium text-pub-ink">
                        Resultados recientes
                        {resultsRound ? (
                          <span className="ml-3 font-sans text-sm font-normal text-pub-muted">{resultsRound}</span>
                        ) : null}
                      </h2>
                      <Link href={`/liga/${league.slug}/matches`} className={sectionLinkClass}>
                        Todos los resultados <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                      </Link>
                    </div>
                    <PublicMatchList>{recentResults.map((m) => matchRow(m, !resultsRound))}</PublicMatchList>
                  </section>
                ) : null}
              </div>
            ) : null}

            <div className="grid gap-6 md:grid-cols-2">
              {/* Líder de goleo (Pichichi) */}
              {topScorer ? (
                <section aria-labelledby="resumen-goleo" className={`${cardClass} flex flex-col`}>
                  <h2 id="resumen-goleo" className="font-display text-xl font-medium text-pub-ink">
                    Líder de goleo individual
                  </h2>
                  <div className="mt-4 flex items-end justify-between gap-4">
                    <div className="min-w-0">
                      <Link
                        href={`/liga/${league.slug}/players/${topScorer.playerId}`}
                        className="pub-focus inline-flex min-h-11 items-center rounded font-display text-lg font-medium text-pub-ink hover:underline"
                      >
                        {topScorer.playerName}
                      </Link>
                      <p className="text-sm text-pub-soft">{topScorer.teamName}</p>
                    </div>
                    <p className="shrink-0 text-right">
                      <span className="font-display text-4xl font-semibold tabular-nums text-pub-accent">
                        {topScorer.totalGoals}
                      </span>{" "}
                      <span className="text-sm text-pub-soft">goles</span>
                    </p>
                  </div>
                  <Link
                    href={`/liga/${league.slug}/standings?tab=scorers`}
                    className={`${sectionLinkClass} mt-auto self-start pt-2`}
                  >
                    Ver tabla completa de goleo{" "}
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  </Link>
                </section>
              ) : null}

              {/* Enlace a Liguilla y Playoff */}
              <section
                aria-labelledby="resumen-liguilla"
                className={`${cardClass} flex flex-col ${topScorer ? "" : "md:col-span-2"}`}
              >
                <h2 id="resumen-liguilla" className="font-display text-xl font-medium text-pub-ink">
                  Liguilla y fases finales
                </h2>
                <p className="mt-2 max-w-prose text-sm leading-6 text-pub-soft">
                  Consulta el cuadro de cruces, cuartos de final, semifinales y la gran final del torneo.
                </p>
                <Link
                  href={`/liga/${league.slug}/standings?tab=playoffs`}
                  className={`${sectionLinkClass} mt-auto self-start pt-2`}
                >
                  Ver bracket de liguilla <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                </Link>
              </section>
            </div>
          </>
        ) : (
          <EmptyState
            tone="inverse"
            title="Sin temporadas activas"
            description="Esta liga aún no tiene temporadas registradas con partidos o clasificaciones."
          />
        )}
      </section>
    </main>
  );
}
