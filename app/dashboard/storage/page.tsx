import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { createClient } from "@/lib/supabase/server";
import { getStorageOverviewAction } from "@/app/dashboard/storage/actions";
import { StorageObjectList } from "@/components/storage/storage-object-list";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

// Nota: formatBytes vive duplicado (server para stats, client para la lista)
// porque las funciones no son serializables como props server -> client.

interface StoragePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function StorageAdminPage({ searchParams }: StoragePageProps) {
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
          title="Almacenamiento"
          description="Archivos subidos y el espacio que ocupan"
        />
        <Card>
          <CardHeader>
            <CardTitle>Acceso restringido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Solo los superadministradores pueden administrar el almacenamiento.
            </p>
          </CardContent>
        </Card>
      </section>
    );
  }

  const sp = await searchParams;
  const rawSearch = typeof sp.q === "string" ? sp.q.trim() : "";
  const overview = await getStorageOverviewAction(rawSearch || undefined);

  return (
    <section className="space-y-6">
      <PageHeader
        backHref="/dashboard"
        backLabel="Volver al panel"
        title="Almacenamiento"
        description="Archivos subidos y el espacio que ocupan"
      />

      {overview.error ? (
        <EmptyState
          title="No se pudo cargar el almacenamiento"
          description="Recarga la página para intentarlo de nuevo"
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {overview.buckets.map((b) => (
              <div key={b.bucket_id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
                <span className="block break-all font-mono text-xs text-gray-500">{b.bucket_id}</span>
                <span className="block font-display text-2xl font-semibold tabular-nums text-gray-900">
                  {b.object_count.toLocaleString("es-MX")}
                </span>
                <span className="text-xs tabular-nums text-gray-600">
                  {b.object_count === 1 ? "archivo" : "archivos"} · {formatBytes(b.total_bytes)}
                </span>
              </div>
            ))}
            {overview.buckets.length === 0 ? (
              <div className="col-span-2 rounded-xl border border-gray-200 bg-white p-4 sm:col-span-3 lg:col-span-4">
                <p className="text-sm text-gray-600">Todavía no hay archivos subidos</p>
              </div>
            ) : null}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Imágenes y archivos de las ligas</CardTitle>
              <p className="mt-1 text-xs text-gray-600">
                El borrado es permanente y queda auditado.
              </p>
            </CardHeader>
            <CardContent>
              <form method="get" className="mb-4 flex gap-2">
                <input
                  type="search"
                  name="q"
                  aria-label="Buscar archivo por ruta"
                  defaultValue={rawSearch}
                  placeholder="Ruta, ej. leagues/…/logo.png"
                  className="min-h-11 w-full min-w-0 max-w-md rounded-lg border border-gray-200 px-3 py-2 text-sm md:min-h-0"
                />
                <button
                  type="submit"
                  className="min-h-11 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors duration-150 hover:bg-gray-50 md:min-h-0"
                >
                  Buscar
                </button>
              </form>
              {overview.objects.length === 0 ? (
                <EmptyState
                  title="Sin archivos"
                  description="No hay archivos que coincidan con la búsqueda."
                />
              ) : (
                <StorageObjectList objects={overview.objects} />
              )}
            </CardContent>
          </Card>
        </>
      )}
    </section>
  );
}
