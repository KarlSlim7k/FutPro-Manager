import { notFound, redirect } from "next/navigation";
import { Metadata } from "next";
import { EmptyState } from "@/components/ui/empty-state";
import { PublicLeagueHeader } from "@/components/public/public-league-header";
import { PublicNav } from "@/components/public/public-nav";
import { StandingsSeasonSelector } from "@/components/standings/standings-season-selector";
import { SeasonStatsTabs, type StatsTabType } from "@/components/stats/season-stats-tabs";
import { TopScorersTable } from "@/components/stats/top-scorers-table";
import { TopAssistsTable } from "@/components/stats/top-assists-table";
import { CleanSheetsTable } from "@/components/stats/clean-sheets-table";
import { FairPlayTable } from "@/components/stats/fair-play-table";
import { StatsPanel } from "@/components/stats/stats-panel";
import { SeasonOverviewCards } from "@/components/stats/season-overview-cards";
import { SocialShareButtons } from "@/components/social/social-share-buttons";
import { formatTopScorerShareText } from "@/lib/social/share-formatter";
import { createPublicClient } from "@/lib/supabase/public";
import { getPublicLeagueBySlug } from "@/lib/leagues/get-public-league";
import { getSeasonStats } from "@/lib/stats/get-season-stats";
import { SEASON_STATUS_LABELS } from "@/lib/labels/status-labels";
import { formatCalendarDate } from "@/lib/dates/format-match-date";
import type { Season } from "@/types/database";

export const revalidate = 60;

type SeasonItem = Pick<Season, "id" | "name" | "slug" | "status" | "start_date" | "end_date">;

interface LeagueStatsPublicPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ seasonId?: string | string[]; tab?: string | string[] }>;
}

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

export async function generateMetadata({
  params,
}: LeagueStatsPublicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicLeagueBySlug(slug);

  if (!data) {
    return { title: "Liga no encontrada | FutPro Manager" };
  }

  const title = `Estadísticas y Líderes - ${data.name} | FutPro Manager`;
  const description = `Tabla de goleo individual, máximos asistentes, vallas invictas y juego limpio en ${data.name}.`;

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

export default async function LeagueStatsPublicPage({
  params,
  searchParams,
}: LeagueStatsPublicPageProps) {
  const { slug } = await params;
  const { seasonId: rawSeasonId, tab: rawTab } = await searchParams;
  const seasonId = Array.isArray(rawSeasonId) ? rawSeasonId[0] : rawSeasonId;
  const tabValue = Array.isArray(rawTab) ? rawTab[0] : rawTab;

  const validTabs: StatsTabType[] = ["scorers", "assists", "clean-sheets", "fair-play"];
  const currentTab: StatsTabType =
    tabValue && validTabs.includes(tabValue as StatsTabType)
      ? (tabValue as StatsTabType)
      : "scorers";

  const league = await getPublicLeagueBySlug(slug);

  if (!league) {
    notFound();
  }

  const supabase = createPublicClient();

  const { data: seasonsData, error: seasonsError } = await supabase
    .from("seasons")
    .select("id, name, slug, status, start_date, end_date")
    .eq("league_id", league.id)
    .order("start_date", { ascending: false });

  if (seasonsError) {
    throw seasonsError;
  }

  const seasons = (seasonsData ?? []) as SeasonItem[];

  if (seasons.length === 0) {
    return (
      <main className="w-full">
        <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
          <PublicLeagueHeader league={league} />
          <PublicNav leagueSlug={league.slug} />
          <EmptyState
            tone="inverse"
            title="Sin temporadas registradas"
            description="Esta liga aún no tiene temporadas registradas. Las estadísticas estarán disponibles cuando existan temporadas y partidos disputados."
          />
        </section>
      </main>
    );
  }

  const fallbackSeason = seasons[0];

  if (seasonId) {
    const hasSeason = seasons.some((seasonItem) => seasonItem.id === seasonId);
    if (!hasSeason) {
      redirect(`/liga/${league.slug}/stats?seasonId=${fallbackSeason.id}`);
    }
  }

  const selectedSeason = seasonId
    ? seasons.find((seasonItem) => seasonItem.id === seasonId)!
    : fallbackSeason;

  const seasonStats = await getSeasonStats({
    supabase,
    leagueId: league.id,
    seasonId: selectedSeason.id,
  });

  return (
    <main className="w-full">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <PublicLeagueHeader league={league} />
        <PublicNav leagueSlug={league.slug} />

        {/* Título, temporada y selector */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-medium text-pub-ink sm:text-3xl">
              Estadísticas y líderes
            </h2>
            <p className="text-sm text-pub-soft">
              Goleadores, asistencias, vallas invictas y juego limpio por temporada.
            </p>
            <p className="text-sm tabular-nums text-pub-muted">
              {selectedSeason.name} · {SEASON_STATUS_LABELS[selectedSeason.status]} ·{" "}
              {formatCalendarDate(selectedSeason.start_date)} – {formatCalendarDate(selectedSeason.end_date)}
            </p>
          </div>
          {seasons.length > 1 && (
            <StandingsSeasonSelector
              leagueSlug={league.slug}
              seasons={seasons}
              selectedSeasonId={selectedSeason.id}
              basePath="/liga"
              subPath="stats"
              tab={currentTab}
            />
          )}
        </div>

        <SocialShareButtons
          variant="compact"
          className="-my-2 -ml-3 self-start sm:ml-0 sm:self-end"
          title={`Estadísticas · ${league.name}`}
          shareText={formatTopScorerShareText({
            leagueName: league.name,
            leaders: seasonStats.topScorers.slice(0, 5).map((scorer, index) => ({
              position: index + 1,
              name: scorer.playerName,
              teamName: scorer.teamName,
              goals: scorer.totalGoals,
            })),
          })}
          imageUrl={`/liga/${league.slug}/stats/opengraph-image`}
          downloadFilename={`estadisticas-${league.slug}`}
        />

        {/* Cifras de la temporada */}
        <SeasonOverviewCards overview={seasonStats.overview} />

        {/* Tabs de estadísticas específicas */}
        <SeasonStatsTabs
          currentTab={currentTab}
          basePath={`/liga/${league.slug}/stats`}
          allowedTabs={["scorers", "assists", "clean-sheets", "fair-play"]}
          defaultTab="scorers"
          theme="dark"
        />

        {/* Contenido de la pestaña activa */}
        {currentTab === "scorers" && (
          <StatsPanel
            id="scorers-heading"
            headingLevel="h3"
            title="Tabla de goleo individual"
            aside={`${seasonStats.topScorers.length} jugadores con gol`}
          >
            <TopScorersTable
              scorers={seasonStats.topScorers}
              leagueSlug={league.slug}
              basePath="/liga"
              theme="dark"
            />
          </StatsPanel>
        )}

        {currentTab === "assists" && (
          <StatsPanel
            id="assists-heading"
            headingLevel="h3"
            title="Máximos asistentes"
            aside={`${seasonStats.topAssists.length} asistentes registrados`}
          >
            <TopAssistsTable
              assists={seasonStats.topAssists}
              leagueSlug={league.slug}
              basePath="/liga"
            />
          </StatsPanel>
        )}

        {currentTab === "clean-sheets" && (
          <StatsPanel
            id="clean-sheets-heading"
            headingLevel="h3"
            title="Vallas invictas por equipo"
            aside="Partidos con portería a cero"
          >
            <CleanSheetsTable
              cleanSheets={seasonStats.cleanSheets}
              leagueSlug={league.slug}
              basePath="/liga"
            />
          </StatsPanel>
        )}

        {currentTab === "fair-play" && (
          <StatsPanel id="fair-play-heading" headingLevel="h3" title="Fair play y amonestaciones">
            <FairPlayTable
              teams={seasonStats.fairPlayTeams}
              players={seasonStats.fairPlayPlayers}
              leagueSlug={league.slug}
              basePath="/liga"
              theme="dark"
              sectionHeadingLevel="h4"
            />
          </StatsPanel>
        )}
      </section>
    </main>
  );
}
