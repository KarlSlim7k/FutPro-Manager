import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { LeagueStatusControl } from "@/components/leagues/league-status-control";
import { LoadErrorNotice } from "@/components/dashboard/load-error-notice";
import { createClient } from "@/lib/supabase/server";
import type { League } from "@/types/database";
import { formatInstant } from "@/lib/dates/format-panel-date";
import { LEAGUE_STATUS_LABELS } from "@/lib/labels/status-labels";
import { formatLeagueLocation } from "@/lib/leagues/format-location";

type AdminLeague = Pick<
  League,
  "id" | "name" | "slug" | "region" | "city" | "state" | "country" | "status" | "is_public" | "created_at"
>;

const LEAGUE_STATUS_VARIANTS: Record<League["status"], "success" | "warning" | "neutral" | "danger"> = {
  active: "success",
  draft: "warning",
  inactive: "neutral",
  archived: "danger",
};

function formatDate(date: string) {
  return formatInstant(date, { dateStyle: "medium" });
}

export default async function LeaguesAdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.global_role !== "super_admin") {
    return (
      <section className="space-y-6">
        <PageHeader
          backHref="/dashboard"
          backLabel="Volver al panel"
          title="Administración de ligas"
          description="Todas las ligas y su estado"
        />
        <EmptyState
          title="Acceso restringido"
          description="Solo los superadministradores pueden cambiar el estado de las ligas."
        />
      </section>
    );
  }

  const { data, error } = await supabase
    .from("leagues")
    .select("id, name, slug, region, city, state, country, status, is_public, created_at")
    .order("created_at", { ascending: false });

  // Un error de carga no es "sin ligas": los contadores quedan en "—" y se avisa.
  if (error) console.error("[leagues-admin] ligas", { code: error.code, message: error.message });
  const loadFailed = Boolean(error);
  const leagues = (error ? [] : (data ?? [])) as AdminLeague[];
  const show = (value: number) => (loadFailed ? "—" : value);

  const counts = {
    active: leagues.filter((l) => l.status === "active").length,
    draft: leagues.filter((l) => l.status === "draft").length,
    inactive: leagues.filter((l) => l.status === "inactive").length,
    archived: leagues.filter((l) => l.status === "archived").length,
  };
  // El color solo aparece cuando hay algo que señalar; un cero va en gris oscuro.
  const summary = [
    { label: "Total de ligas", value: leagues.length, color: "text-gray-900" },
    { label: "Activas", value: counts.active, color: counts.active > 0 ? "text-emerald-700" : "text-gray-900" },
    { label: "En borrador", value: counts.draft, color: counts.draft > 0 ? "text-amber-700" : "text-gray-900" },
    { label: "Inactivas o archivadas", value: counts.inactive + counts.archived, color: "text-gray-900" },
  ];

  return (
    <section className="space-y-6">
      <PageHeader
        backHref="/dashboard"
        backLabel="Volver al panel"
        title="Administración de ligas"
        description="Todas las ligas y su estado"
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {summary.map((item) => (
          <div key={item.label} className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
            <span className="block text-xs font-medium text-gray-600">{item.label}</span>
            <span className={`mt-1 block font-display text-2xl font-semibold tabular-nums ${item.color}`}>
              {show(item.value)}
            </span>
          </div>
        ))}
      </div>

      {loadFailed ? (
        <LoadErrorNotice title="No se pudieron cargar las ligas" />
      ) : leagues.length === 0 ? (
        <EmptyState
          title="Sin ligas"
          description="Aún no hay ligas registradas en la plataforma."
        />
      ) : (
        <>
          {/* Mobile Cards (< md) */}
          <div className="space-y-2.5 md:hidden">
            {leagues.map((league) => (
              <div key={league.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block truncate font-medium text-gray-900">{league.name}</span>
                    <span className="block truncate font-mono text-xs text-gray-500">/{league.slug}</span>
                  </div>
                  <StatusBadge variant={LEAGUE_STATUS_VARIANTS[league.status]}>
                    {LEAGUE_STATUS_LABELS[league.status]}
                  </StatusBadge>
                </div>
                <p className="mt-1 text-xs text-gray-600">{formatLeagueLocation(league) || "Sin ubicación"}</p>
                <p className="mt-0.5 text-xs tabular-nums text-gray-500">Creada: {formatDate(league.created_at)}</p>
                <div className="mt-3 border-t border-gray-100 pt-3">
                  <LeagueStatusControl leagueId={league.id} status={league.status} />
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (md+) */}
          <div className="hidden overflow-x-auto rounded-xl border border-gray-200 md:block">
            <table className="min-w-full divide-y divide-gray-200 bg-white text-sm">
              <thead className="bg-gray-50 text-left text-xs text-gray-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Liga</th>
                  <th className="px-4 py-3 font-medium">Ubicación</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium">Visibilidad</th>
                  <th className="px-4 py-3 font-medium">Creada</th>
                  <th className="px-4 py-3 text-right font-medium">Cambiar estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {leagues.map((league) => (
                  <tr key={league.id}>
                    <td className="px-4 py-3">
                      <span className="block font-medium text-gray-900">{league.name}</span>
                      <span className="block font-mono text-xs text-gray-500">/{league.slug}</span>
                    </td>
                    <td className="px-4 py-3">{formatLeagueLocation(league) || "—"}</td>
                    <td className="px-4 py-3">
                      <StatusBadge variant={LEAGUE_STATUS_VARIANTS[league.status]}>
                        {LEAGUE_STATUS_LABELS[league.status]}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge variant={league.is_public ? "success" : "info"}>
                        {league.is_public ? "Pública" : "Privada"}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{formatDate(league.created_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <LeagueStatusControl leagueId={league.id} status={league.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
