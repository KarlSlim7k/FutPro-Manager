import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { PlanLimitPaywall } from "@/components/billing/plan-limit-paywall";
import { CsvUploader } from "@/components/csv/csv-uploader";
import { verifyTeamCreationLimit } from "@/lib/billing/plan-limits";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import { importTeamsCsvAction } from "./actions";

interface ImportTeamsPageProps {
  params: Promise<{ slug: string }>;
}

const TEAM_CSV_TEMPLATE = `nombre,fundacion,color_primario,color_secundario,estado
Deportivo Perote,1998,#FF0000,#FFFFFF,active
Real Azteca F.C.,2012,#00FF00,#000000,active
Atlético San José,2005,#0000FF,#FFFF00,active`;

export default async function ImportTeamsPage({ params }: ImportTeamsPageProps) {
  const { slug } = await params;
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

  if (!permissions.canManageLeague) {
    redirect(`/dashboard/leagues/${slug}/teams`);
  }

  const planLimit = await verifyTeamCreationLimit(supabase, league.id);

  const handleImport = async (content: string) => {
    "use server";
    return importTeamsCsvAction(slug, content);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Importar equipos por CSV"
        description={`Importa clubes y equipos a ${league.name}.`}
        action={
          <Link
            href={`/dashboard/leagues/${slug}/teams`}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition-colors duration-150 sm:h-9 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Volver a equipos
          </Link>
        }
      />

      {planLimit.allowed ? (
        <CsvUploader
          title="Archivo de equipos"
          description="Sube un archivo delimitado por comas con las columnas: nombre, fundacion, color_primario, color_secundario, estado."
          templateFileName={`plantilla-equipos-${slug}.csv`}
          templateCsvContent={TEAM_CSV_TEMPLATE}
          onImport={handleImport}
        />
      ) : (
        <PlanLimitPaywall item="más equipos" check={planLimit} />
      )}
    </div>
  );
}
