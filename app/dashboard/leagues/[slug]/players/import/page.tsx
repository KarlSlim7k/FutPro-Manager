import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { CsvUploader } from "@/components/csv/csv-uploader";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import { importPlayersCsvAction } from "./actions";

interface ImportPlayersPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ seasonId?: string }>;
}

const PLAYER_CSV_TEMPLATE = `nombre,apellidos,equipo,dorsal,posicion,pie_dominante,nacimiento
Carlos,Mendoza,Deportivo Perote,10,Delantero,Derecho,1995-04-12
Luis Fernando,Gómez,Real Azteca,1,Portero,Izquierdo,1998-11-23
Roberto,Hernández,Deportivo Perote,4,Defensa,Derecho,2001-07-08
Miguel Ángel,Reyes,Real Azteca,8,Mediocampista,Ambidiestro,1999-02-15`;

export default async function ImportPlayersPage({ params, searchParams }: ImportPlayersPageProps) {
  const { slug } = await params;
  const { seasonId } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: league, error } = await supabase
    .from("leagues")
    .select("id, name, slug")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !league) {
    notFound();
  }

  const permissions = await getLeaguePermissions({
    supabase,
    userId: user.id,
    leagueId: league.id,
  });

  if (!permissions.canManagePlayers && !permissions.canManageLeague) {
    redirect(`/dashboard/leagues/${slug}/players`);
  }

  // Fetch active seasons for optional assignment
  const { data: seasons } = await supabase
    .from("seasons")
    .select("id, name, status")
    .eq("league_id", league.id)
    .order("created_at", { ascending: false });

  const handleImport = async (content: string) => {
    "use server";
    return importPlayersCsvAction(slug, content, seasonId);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Importar Jugadores por CSV"
        description={`Carga masiva de futbolistas y asignación a plantillas para ${league.name}.`}
        action={
          <Link
            href={`/dashboard/leagues/${slug}/players`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Volver a Jugadores
          </Link>
        }
      />

      {seasons && seasons.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-2">
            Vincular automáticamente a una temporada (opcional):
          </label>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/dashboard/leagues/${slug}/players/import`}
              aria-current={!seasonId ? "true" : undefined}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                !seasonId
                  ? "border-emerald-700 bg-emerald-700 text-white"
                  : "border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50"
              }`}
            >
              Solo registrar en catálogo
            </Link>
            {seasons.map((s) => (
              <Link
                key={s.id}
                href={`/dashboard/leagues/${slug}/players/import?seasonId=${s.id}`}
                aria-current={seasonId === s.id ? "true" : undefined}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  seasonId === s.id
                    ? "border-emerald-700 bg-emerald-700 text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50"
                }`}
              >
                Inscribir en {s.name} ({s.status})
              </Link>
            ))}
          </div>
          {seasonId && (
            <p className="mt-2 text-xs text-emerald-800">
              ✓ Si el archivo incluye la columna de equipo, los jugadores se inscribirán automáticamente a su club en esta temporada.
            </p>
          )}
        </div>
      )}

      <CsvUploader
        title="Archivo de Jugadores"
        description="Sube un archivo delimitado por comas con las columnas: nombre, apellidos, equipo (opcional), dorsal (opcional), posicion (opcional), pie_dominante (opcional), nacimiento (opcional)."
        templateFileName={`plantilla-jugadores-${slug}.csv`}
        templateCsvContent={PLAYER_CSV_TEMPLATE}
        onImport={handleImport}
      />
    </div>
  );
}
