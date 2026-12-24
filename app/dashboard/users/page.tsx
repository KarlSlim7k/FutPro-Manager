import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/status-badge";
import { RoleBadge } from "@/components/members/role-badge";
import { createClient } from "@/lib/supabase/server";
import { listUsersViaRpcAction } from "@/app/dashboard/users/actions";
import { UserRoleControls, UserSuspensionControls } from "@/components/users/user-admin-controls";
import type { AppRole } from "@/types/database";
import { formatInstant } from "@/lib/dates/format-panel-date";

interface UsersPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const VALID_ROLES: AppRole[] = [
  "super_admin",
  "league_admin",
  "team_admin",
  "coach",
  "referee",
  "viewer",
];

/** Dato desconocido: se ve "—" y los lectores de pantalla oyen "No disponible". */
function Unknown() {
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">No disponible</span>
    </>
  );
}

/** Suspendido se marca; activo no lleva marca; desconocido se ve como "—". */
function AccountStatus({ isSuspended }: { isSuspended: boolean | null }) {
  if (isSuspended === null) {
    return (
      <span className="text-xs text-gray-500">
        Estado: <Unknown />
      </span>
    );
  }
  return isSuspended ? <StatusBadge variant="danger">Suspendido</StatusBadge> : null;
}

function getString(sp: Record<string, string | string[] | undefined>, key: string) {
  const v = sp[key];
  return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
}

export default async function UsersPage({ searchParams }: UsersPageProps) {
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
          title="Usuarios"
          description="Directorio de usuarios registrados (solo super_admin)"
        />
        <Card>
          <CardHeader>
            <CardTitle>Acceso restringido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Solo los super administradores pueden ver el directorio de usuarios.
            </p>
          </CardContent>
        </Card>
      </section>
    );
  }

  const sp = await searchParams;

  // Filtros validados server-side (allowlist): valores inválidos se ignoran sin crash.
  const filterRole = VALID_ROLES.includes(getString(sp, "role") as AppRole)
    ? (getString(sp, "role") as AppRole)
    : undefined;
  const filterQuery = getString(sp, "q");
  const page = Math.max(0, Number(getString(sp, "page") ?? "0") || 0);
  const PAGE_SIZE = 200;

  // RPC admin_list_users: incluye email, ultimo acceso, ligas y estado de la cuenta;
  // busca tambien por email. Si falla (el error real queda en el log del servidor),
  // cae a una consulta directa a profiles con datos incompletos. Lo que el respaldo
  // no puede saber se representa como null y se muestra como "—", nunca como 0 ni "activo".
  const rpcResult = await listUsersViaRpcAction({
    role: filterRole,
    search: filterQuery,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });

  type UserRow = {
    id: string;
    email: string | null;
    full_name: string | null;
    display_name: string | null;
    avatar_url: string | null;
    phone: string | null;
    global_role: AppRole;
    /** null = desconocido (respaldo o version vieja del RPC). */
    is_suspended: boolean | null;
    created_at: string;
    last_sign_in_at: string | null;
    /** null = desconocido. */
    league_memberships: number | null;
  };

  let users: UserRow[] = [];
  let usingFallback = false;
  let loadFailed = false;

  if (!rpcResult.error) {
    users = rpcResult.users.map((u) => ({
      ...u,
      is_suspended: u.is_suspended ?? null,
      league_memberships: u.league_memberships ?? null,
    }));
  } else {
    usingFallback = true;
    let query = supabase
      .from("profiles")
      .select("id, full_name, display_name, avatar_url, phone, global_role, created_at")
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);
    if (filterRole) query = query.eq("global_role", filterRole);
    const { data, error: profilesError } = await query;
    if (profilesError) {
      loadFailed = true;
      console.error("[users] fallo la consulta de respaldo a profiles", {
        code: profilesError.code,
        message: profilesError.message,
      });
    }
    const rows = data ?? [];
    const q = filterQuery?.toLowerCase();
    users = rows
      .filter((p) => {
        if (!q) return true;
        const name = (p.full_name ?? p.display_name ?? "").toLowerCase();
        const phone = (p.phone ?? "").toLowerCase();
        return name.includes(q) || phone.includes(q);
      })
      .map((p) => ({
        id: p.id,
        email: null,
        full_name: p.full_name,
        display_name: p.display_name,
        avatar_url: p.avatar_url,
        phone: p.phone,
        global_role: p.global_role,
        is_suspended: null,
        created_at: p.created_at,
        last_sign_in_at: null,
        league_memberships: null,
      }));
  }

  // Conteos por rol: con RPC, una llamada ligera por rol; con respaldo, perfiles visibles.
  // null = no se pudo contar (no es lo mismo que 0).
  const countsByRole = new Map<AppRole, number | null>();
  if (!usingFallback) {
    for (const role of VALID_ROLES) {
      const roleResult = await listUsersViaRpcAction({ role, limit: 500 });
      countsByRole.set(role, roleResult.error ? null : roleResult.users.length);
    }
  } else {
    const { data: allProfiles, error: countsError } = await supabase
      .from("profiles")
      .select("global_role")
      .limit(1000);
    if (countsError) {
      console.error("[users] fallo el conteo de respaldo por rol", {
        code: countsError.code,
        message: countsError.message,
      });
      for (const role of VALID_ROLES) countsByRole.set(role, null);
    } else {
      for (const role of VALID_ROLES) countsByRole.set(role, 0);
      for (const p of allProfiles ?? []) {
        countsByRole.set(p.global_role, (countsByRole.get(p.global_role) ?? 0) + 1);
      }
    }
  }

  function formatDateTime(value: string | null) {
    if (!value) return null;
    return formatInstant(value, { dateStyle: "medium" });
  }

  return (
    <section className="space-y-6">
      <PageHeader
        backHref="/dashboard"
        backLabel="Volver al panel"
        title="Usuarios"
        description="Directorio de usuarios registrados (solo super_admin)"
      />

      <div className="flex flex-wrap items-center gap-2">
        <a
          href="/dashboard/users"
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
            !filterRole
              ? "border-emerald-600 bg-emerald-600 text-white"
              : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
          }`}
        >
          Todos
        </a>
        {VALID_ROLES.map((role) => {
          const count = countsByRole.get(role);
          if (count === 0) return null;
          return (
            <a
              key={role}
              href={`/dashboard/users?role=${role}`}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                filterRole === role
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
              }`}
            >
              {typeof count === "number" ? `${role} (${count})` : role}
            </a>
          );
        })}
      </div>

      {usingFallback && !loadFailed ? (
        <div
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
        >
          <p className="font-semibold">Datos incompletos</p>
          <p className="mt-1">
            No se pudieron cargar el correo, el último acceso, las ligas ni el estado de cada
            cuenta; aparecen como «—». Mientras tanto no se puede suspender ni rehabilitar
            cuentas, y la búsqueda solo usa nombre y teléfono. Recarga la página; si sigue igual,
            inténtalo de nuevo más tarde.
          </p>
        </div>
      ) : null}

      {loadFailed ? null : (
        <p className="text-sm text-gray-500">
          Mostrando {users.length} usuario(s)
          {filterQuery ? ` que coinciden con "${filterQuery}"` : ""}
          {users.length === PAGE_SIZE ? " (primeros 200; usa filtros para acotar)" : ""}.
        </p>
      )}

      {loadFailed ? (
        <EmptyState
          title="No se pudo cargar la lista de usuarios"
          description="Recarga la página; si sigue igual, inténtalo de nuevo más tarde."
        />
      ) : users.length === 0 ? (
        <EmptyState
          title="Sin usuarios"
          description="No hay usuarios que coincidan con los filtros seleccionados."
        />
      ) : (
        <>
          {/* Mobile Cards (< md) */}
          <div className="space-y-2.5 md:hidden">
            {users.map((u) => (
              <div
                key={u.id}
                className="space-y-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  <Avatar
                    src={u.avatar_url}
                    alt={u.full_name ?? u.display_name ?? "Usuario"}
                    fallback={u.full_name ?? u.display_name ?? undefined}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-gray-900">
                      {u.full_name ?? u.display_name ?? "Sin nombre"}
                    </span>
                    {u.email ? (
                      <a
                        href={`mailto:${u.email}`}
                        className="block truncate text-xs text-emerald-700 hover:underline"
                      >
                        {u.email}
                      </a>
                    ) : (
                      <span className="block text-xs text-gray-500">
                        Correo: <Unknown />
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <RoleBadge role={u.global_role} />
                    <AccountStatus isSuspended={u.is_suspended} />
                  </div>
                </div>

                <dl className="grid grid-cols-3 gap-2 text-xs">
                  <div className="min-w-0">
                    <dt className="text-gray-500">Ligas</dt>
                    <dd className="font-medium text-gray-900">
                      {u.league_memberships ?? <Unknown />}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-gray-500">Registro</dt>
                    <dd className="font-medium text-gray-900">{formatDateTime(u.created_at)}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-gray-500">Último acceso</dt>
                    <dd className="font-medium text-gray-900">
                      {formatDateTime(u.last_sign_in_at) ?? <Unknown />}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col gap-3 border-t border-gray-100 pt-3">
                  <UserRoleControls
                    targetUserId={u.id}
                    currentRole={u.global_role}
                    isSelf={u.id === user.id}
                  />
                  {u.is_suspended !== null ? (
                    <UserSuspensionControls targetUserId={u.id} isSuspended={u.is_suspended} />
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (md+) */}
          <div className="hidden overflow-x-auto rounded-lg border border-gray-200 md:block">
            <table className="min-w-full divide-y divide-gray-200 bg-white text-sm">
              <thead className="bg-gray-50 text-left text-xs font-semibold uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Usuario</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Rol global</th>
                  <th className="px-4 py-3">Ligas</th>
                  <th className="px-4 py-3">Registro</th>
                  <th className="px-4 py-3">Último acceso</th>
                  <th className="px-4 py-3">Administración</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={u.avatar_url}
                          alt={u.full_name ?? u.display_name ?? "Usuario"}
                          fallback={u.full_name ?? u.display_name ?? undefined}
                          size="sm"
                        />
                        <div>
                          <span className="block font-medium text-gray-900">
                            {u.full_name ?? u.display_name ?? "Sin nombre"}
                          </span>
                          {u.phone ? (
                            <span className="block text-[11px] text-gray-500">{u.phone}</span>
                          ) : null}
                          <span className="block font-mono text-[10px] text-gray-400">{u.id}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {u.email ? (
                        <a
                          href={`mailto:${u.email}`}
                          className="text-emerald-700 hover:underline"
                        >
                          {u.email}
                        </a>
                      ) : (
                        <Unknown />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <RoleBadge role={u.global_role} />
                        <AccountStatus isSuspended={u.is_suspended} />
                      </div>
                    </td>
                    <td className="px-4 py-3">{u.league_memberships ?? <Unknown />}</td>
                    <td className="px-4 py-3">{formatDateTime(u.created_at)}</td>
                    <td className="px-4 py-3">{formatDateTime(u.last_sign_in_at) ?? <Unknown />}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-2">
                        <UserRoleControls
                          targetUserId={u.id}
                          currentRole={u.global_role}
                          isSelf={u.id === user.id}
                        />
                        {u.is_suspended !== null ? (
                          <UserSuspensionControls targetUserId={u.id} isSuspended={u.is_suspended} />
                        ) : null}
                      </div>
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
