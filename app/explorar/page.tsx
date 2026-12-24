import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { PublicButton } from "@/components/public/public-button";
import { PublicShell } from "@/components/public/public-shell";
import { FavoriteTeamsBar } from "@/components/favorites/favorite-teams-bar";
import {
  LeagueSearchExplorer,
  type LeagueExplorerItem,
} from "@/components/leagues/league-search-explorer";
import { createPublicClient } from "@/lib/supabase/public";
import { PublicDataError } from "@/components/public/public-data-error";

export const metadata: Metadata = {
  title: "Explorar Ligas y Torneos",
  description:
    "Directorio público de ligas y torneos de fútbol amateur. Encuentra tu equipo, consulta resultados, calendarios y tablas de posiciones.",
  openGraph: {
    title: "Explorar Ligas y Torneos | FutPro Manager",
    description:
      "Directorio público de ligas y torneos de fútbol amateur. Encuentra tu equipo, consulta resultados y tablas de posiciones.",
    type: "website",
    locale: "es_MX",
    siteName: "FutPro Manager",
    images: [{ url: "/og/futpro-manager.jpg", width: 1200, height: 630 }],
  },
};

interface SearchProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

export default async function ExploreLeaguesPage({ searchParams }: SearchProps) {
  const { q } = await searchParams;
  const initialQuery = Array.isArray(q) ? q[0] : q ?? "";

  let leagues: LeagueExplorerItem[] = [];
  let unavailable = false;
  try {
    const supabase = createPublicClient();
    const { data: leaguesData, error } = await supabase
      .from("leagues")
      .select("id, name, slug, description, logo_url, status")
      .eq("is_public", true)
      .eq("status", "active")
      .order("name", { ascending: true })
      .limit(100);

    if (error) throw error;
    leagues = (leaguesData ?? []) as LeagueExplorerItem[];
  } catch (error) {
    console.error("[public/explore] Unable to load leagues", error);
    unavailable = true;
  }

  return (
    <PublicShell header="back">
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {/* Encabezado principal */}
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
              Ligas y torneos
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-pub-soft">
              Consulta partidos, plantillas de jugadores, resultados y tablas de posiciones de
              las ligas activas en la plataforma.
            </p>
          </div>

          <PublicButton href="/login?mode=register" className="shrink-0">
            <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            Registrar mi liga
          </PublicButton>
        </div>

        {/* Barra de equipos favoritos del usuario */}
        <div className="mt-8 empty:hidden">
          <FavoriteTeamsBar />
        </div>

        {/* Explorador reactivo de ligas */}
        <div className="mt-8">
          {unavailable ? (
            <PublicDataError />
          ) : (
            <LeagueSearchExplorer initialLeagues={leagues} initialQuery={initialQuery} />
          )}
        </div>
      </main>
    </PublicShell>
  );
}
