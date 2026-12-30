import { notFound, redirect } from "next/navigation";
import { Metadata } from "next";
import { Suspense } from "react";
import { StandingsSeasonSelector } from "@/components/standings/standings-season-selector";

import { EmptyState } from "@/components/ui/empty-state";
import { PublicLeagueHeader } from "@/components/public/public-league-header";
import { PublicNav } from "@/components/public/public-nav";
import { createPublicClient } from "@/lib/supabase/public";
import { getPublicLeagueBySlug } from "@/lib/leagues/get-public-league";
import type { Season } from "@/types/database";

import { SeasonStatsTabs, type StatsTabType } from "@/components/stats/season-stats-tabs";
import { StandingsContent } from "./standings-content";
import { SocialShareButtons } from "@/components/social/social-share-buttons";
import { formatStandingsShareText } from "@/lib/social/share-formatter";

export const revalidate = 60;

// Solo las pestañas que esta pantalla sabe mostrar.
const STANDINGS_TABS: StatsTabType[] = ["standings", "playoffs", "scorers", "fair-play"];

type SeasonItem = Pick<Season, "id" | "name" | "slug" | "status" | "start_date" | "end_date">;

interface LeagueStandingsPublicPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ seasonId?: string | string[]; tab?: string | string[] }>;
}

export async function generateMetadata({ params }: LeagueStandingsPublicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicLeagueBySlug(slug);

  if (!data) {
    return { title: "Liga no encontrada | FutPro Manager" };
  }

  const title = `Tabla de posiciones - ${data.name} | FutPro Manager`;
  const description = `Tabla pública de posiciones de ${data.name}.`;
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

interface StandingsShareProps {
  league: { id: string; name: string; slug: string };
  seasonName: string;
  topTeams: Array<{ position: number; name: string; points: number }>;
}

function StandingsShare({ league, seasonName, topTeams }: StandingsShareProps) {
  return (
    <SocialShareButtons
      variant="compact"
      className="-my-2 -ml-3 self-start sm:ml-0 sm:self-end"
      title={`Tabla de posiciones · ${league.name}`}
      shareText={formatStandingsShareText({ leagueName: league.name, seasonName, topTeams })}
      imageUrl={`/liga/${league.slug}/standings/opengraph-image`}
      downloadFilename={`tabla-${league.slug}`}
    />
  );
}

/** Top 5 real para el texto, con el mismo orden y desempate que la tabla en pantalla. */
async function StandingsShareWithTop({
  league,
  seasonId,
  seasonName,
}: {
  league: StandingsShareProps["league"];
  seasonId: string;
  seasonName: string;
}) {
  const supabase = createPublicClient();
  const [{ data: standings }, { data: teams }] = await Promise.all([
    supabase
      .from("standings")
      .select("team_id, points, goal_difference, goals_for")
      .eq("league_id", league.id)
      .eq("season_id", seasonId),
    supabase.from("teams").select("id, name").eq("league_id", league.id),
  ]);

  const names = new Map((teams ?? []).map((team) => [team.id, team.name]));
  const topTeams = (standings ?? [])
    .map((row) => ({ ...row, name: names.get(row.team_id) ?? "Equipo" }))
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.goal_difference - a.goal_difference ||
        (b.goals_for ?? -1) - (a.goals_for ?? -1) ||
        a.name.localeCompare(b.name, "es", { sensitivity: "base" })
    )
    .slice(0, 5)
    .map((row, index) => ({ position: index + 1, name: row.name, points: row.points }));

  return <StandingsShare league={league} seasonName={seasonName} topTeams={topTeams} />;
}

export default async function LeagueStandingsPublicPage({ params, searchParams }: LeagueStandingsPublicPageProps) {
  const { slug } = await params;
  const { seasonId: rawSeasonId, tab: rawTab } = await searchParams;
  const seasonId = Array.isArray(rawSeasonId) ? rawSeasonId[0] : rawSeasonId;
  const tabValue = Array.isArray(rawTab) ? rawTab[0] : rawTab;
  const currentTab: StatsTabType =
    tabValue === "scorers" || tabValue === "fair-play" || tabValue === "playoffs"
      ? tabValue
      : "standings";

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
            description="Esta liga aún no tiene temporadas registradas. La tabla de posiciones estará disponible cuando existan temporadas."
          />
        </section>
      </main>
    );
  }

  const fallbackSeason = seasons[0];

  if (seasonId) {
    const hasSeason = seasons.some((seasonItem) => seasonItem.id === seasonId);
    if (!hasSeason) {
      redirect(`/liga/${league.slug}/standings?seasonId=${fallbackSeason.id}`);
    }
  }

  const selectedSeason = seasonId ? seasons.find((seasonItem) => seasonItem.id === seasonId)! : fallbackSeason;

  return (
    <main className="w-full">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <PublicLeagueHeader league={league} />
        <PublicNav leagueSlug={league.slug} />

        <div className="flex flex-col gap-3">
          {seasons.length > 1 ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-sm text-pub-soft">Temporada</span>
              <StandingsSeasonSelector
                leagueSlug={league.slug}
                seasons={seasons.map((seasonItem) => ({ id: seasonItem.id, name: seasonItem.name }))}
                selectedSeasonId={selectedSeason.id}
                basePath="/liga"
                tab={currentTab === "standings" ? undefined : currentTab}
              />
            </div>
          ) : null}

          <SeasonStatsTabs
            currentTab={currentTab}
            basePath={`/liga/${league.slug}/standings`}
            allowedTabs={STANDINGS_TABS}
          />
        </div>

        <Suspense
          key={selectedSeason.id}
          fallback={<StandingsShare league={league} seasonName={selectedSeason.name} topTeams={[]} />}
        >
          <StandingsShareWithTop
            league={league}
            seasonId={selectedSeason.id}
            seasonName={selectedSeason.name}
          />
        </Suspense>

        <Suspense
          key={`${selectedSeason.id}-${currentTab}`}
          fallback={
            <div
              role="status"
              aria-label="Cargando tabla de posiciones"
              className="rounded-2xl border border-pub-line bg-pub-card p-4 sm:p-5"
            >
              <div className="space-y-3" aria-hidden>
                <div className="h-4 w-full rounded bg-pub-raised" />
                <div className="h-4 w-5/6 rounded bg-pub-raised" />
                <div className="h-4 w-4/6 rounded bg-pub-raised" />
                <div className="h-4 w-3/6 rounded bg-pub-raised" />
              </div>
            </div>
          }
        >
          <StandingsContent
            leagueId={league.id}
            leagueSlug={league.slug}
            seasonId={selectedSeason.id}
            seasonName={selectedSeason.name}
            seasonStatus={selectedSeason.status}
            seasonStart={selectedSeason.start_date}
            seasonEnd={selectedSeason.end_date}
            currentTab={currentTab}
          />
        </Suspense>
      </section>
    </main>
  );
}
