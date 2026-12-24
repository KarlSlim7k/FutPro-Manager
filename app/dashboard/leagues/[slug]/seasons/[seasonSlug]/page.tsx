import Link from "next/link";
import { CalendarPlus, ShieldAlert } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { PageHeader } from "@/components/ui/page-header";
import { SectionLinkList } from "@/components/teams/section-link-list";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import type { League, Season } from "@/types/database";
import { formatCalendarDay } from "@/lib/dates/format-panel-date";
import { SEASON_STATUS_LABELS } from "@/lib/labels/status-labels";

type LeagueSummary = Pick<League, "id" | "name" | "slug">;
type SeasonDetail = Pick<
  Season,
  "id" | "name" | "slug" | "status" | "start_date" | "end_date"
>;

interface SeasonDetailPageProps {
  params: Promise<{ slug: string; seasonSlug: string }>;
}

function formatDate(date: string) {
  return formatCalendarDay(date, { dateStyle: "medium" });
}

export default async function SeasonDetailPage({ params }: SeasonDetailPageProps) {
  const { slug, seasonSlug } = await params;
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

  const { data: seasonData, error: seasonError } = await supabase
    .from("seasons")
    .select("id, name, slug, status, start_date, end_date")
    .eq("league_id", league.id)
    .eq("slug", seasonSlug)
    .maybeSingle();

  if (seasonError) {
    throw seasonError;
  }

  if (!seasonData) {
    notFound();
  }

  const season = seasonData as SeasonDetail;

  const permissions = await getLeaguePermissions({
    supabase,
    userId: user.id,
    leagueId: league.id,
  });

  return (
    <section className="space-y-6">
      <PageHeader
        backHref={`/dashboard/leagues/${league.slug}/seasons`}
        backLabel="Volver a temporadas"
        title={season.name}
        description={
          <>
            Liga: <span className="font-medium text-gray-900">{league.name}</span>
          </>
        }
        action={
          permissions.canManageLeague ? (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/dashboard/leagues/${league.slug}/seasons/${season.slug}/discipline`}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition-colors duration-150 sm:h-9 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
              >
                <ShieldAlert className="h-4 w-4 text-gray-500" aria-hidden />
                Control disciplinario
              </Link>
              <Link
                href={`/dashboard/leagues/${league.slug}/seasons/${season.slug}/fixtures`}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition-colors duration-150 sm:h-9 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
              >
                <CalendarPlus className="h-4 w-4 text-gray-500" aria-hidden />
                Generar calendario
              </Link>
            </div>
          ) : undefined
        }
      />

      <SectionLinkList
        label="Secciones de la temporada"
        links={[
          {
            href: `/dashboard/leagues/${league.slug}/teams`,
            label: "Equipos de la temporada",
            description: "Equipos de la liga y sus plantillas",
          },
          {
            href: `/dashboard/leagues/${league.slug}/matches`,
            label: "Partidos",
            description: "Programación de la liga",
          },
          {
            href: `/dashboard/leagues/${league.slug}/seasons/${season.slug}/standings`,
            label: "Tabla de posiciones",
            description: "Clasificación de esta temporada",
          },
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle>Información de temporada</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Eyebrow>Nombre</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{season.name}</p>
          </div>
          <div>
            <Eyebrow>Dirección en la web</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{season.slug}</p>
          </div>
          <div>
            <Eyebrow>Estado</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{SEASON_STATUS_LABELS[season.status]}</p>
          </div>
          <div>
            <Eyebrow>Fecha de inicio</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{formatDate(season.start_date)}</p>
          </div>
          <div>
            <Eyebrow>Fecha de fin</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{formatDate(season.end_date)}</p>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
