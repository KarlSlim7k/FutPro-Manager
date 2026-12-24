import Link from "next/link";
import { Sparkles, ShieldAlert } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import type { League, Season } from "@/types/database";
import { formatCalendarDay, formatInstant } from "@/lib/dates/format-panel-date";

type LeagueSummary = Pick<League, "id" | "name" | "slug">;
type SeasonDetail = Pick<
  Season,
  "id" | "name" | "slug" | "status" | "start_date" | "end_date" | "created_at"
>;

interface SeasonDetailPageProps {
  params: Promise<{ slug: string; seasonSlug: string }>;
}

function formatStatus(status: Season["status"]) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatDate(date: string) {
  return formatCalendarDay(date, { dateStyle: "full" });
}

function formatDateTime(date: string) {
  return formatInstant(date, { dateStyle: "full", timeStyle: "short" });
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
    .select("id, name, slug, status, start_date, end_date, created_at")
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
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
              >
                <ShieldAlert className="h-4 w-4 text-red-700" aria-hidden />
                Control Disciplinario
              </Link>
              <Link
                href={`/dashboard/leagues/${league.slug}/seasons/${season.slug}/fixtures`}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
              >
                <Sparkles className="h-4 w-4 text-emerald-700" aria-hidden />
                Generar Calendario
              </Link>
            </div>
          ) : undefined
        }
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
            <Eyebrow>Slug</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{season.slug}</p>
          </div>
          <div>
            <Eyebrow>Estado</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{formatStatus(season.status)}</p>
          </div>
          <div>
            <Eyebrow>Fecha de creación</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{formatDateTime(season.created_at)}</p>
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

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Equipos de la temporada</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Consulta el catálogo de equipos de la liga para gestionar registros por temporada.
            </p>
            <TextLink
              href={`/dashboard/leagues/${league.slug}/teams`}
            >
              Ver equipos de la liga
            </TextLink>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Partidos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Consulta la programación de partidos de la liga.
            </p>
            <TextLink
              href={`/dashboard/leagues/${league.slug}/matches`}
            >
              Ver partidos
            </TextLink>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tabla de posiciones</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Consulta la clasificación actual de los equipos en esta temporada.
            </p>
            <TextLink
              href={`/dashboard/leagues/${league.slug}/seasons/${season.slug}/standings`}
            >
              Ver tabla de posiciones
            </TextLink>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
