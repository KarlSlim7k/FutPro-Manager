import { notFound, redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";
import { createClient } from "@/lib/supabase/server";
import { mexicoDayEndIso, mexicoDayStartIso } from "@/lib/dates/mexico-time";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import { AuditLogFilters } from "@/components/audit/audit-log-filters";
import { AuditRetentionForm } from "@/components/audit/audit-retention-form";
import { parseAuditAction, parseAuditEntityType } from "@/lib/audit/audit-filters";
import { filterAuditLogsByQuery } from "@/lib/audit/audit-search";
import { AuditLogTable, type AuditLogRow } from "@/components/audit/audit-log-table";
import {
  AUDIT_PAGE_SIZE,
  AUDIT_SEARCH_LIMIT,
  AuditPagination,
  buildAuditPageHref,
  parseAuditPage,
} from "@/components/audit/audit-pagination";
import { formatCount } from "@/lib/labels/plural";

interface AuditPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AuditPage({ params, searchParams }: AuditPageProps) {
  const { slug } = await params;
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

  const league = leagueData;

  const permissions = await getLeaguePermissions({
    supabase,
    userId: user.id,
    leagueId: league.id,
  });

  if (!permissions.canViewAuditLogs) {
    return (
      <section className="space-y-6">
        <PageHeader
          backHref={`/dashboard/leagues/${league.slug}`}
          backLabel="Volver a la liga"
          title="Auditoría"
          description={`Auditoría de ${league.name}`}
        />
        <Card>
          <CardHeader>
            <CardTitle>Acceso restringido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Solo los administradores de la liga pueden ver los registros de auditoría.
            </p>
          </CardContent>
        </Card>
      </section>
    );
  }

  const sp = await searchParams;
  const getString = (key: string) => {
    const v = sp[key];
    return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
  };

  const rawAction = getString("action");
  const rawEntityType = getString("entityType");
  const filterAction = parseAuditAction(rawAction);
  const filterEntityType = parseAuditEntityType(rawEntityType);
  const filterQuery = getString("q");

  const rawActorId = getString("actorId");
  const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const filterActorId = rawActorId && UUID_REGEX.test(rawActorId) ? rawActorId : undefined;

  const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
  const rawFrom = getString("from");
  const rawTo = getString("to");
  const currentFrom = rawFrom && DATE_REGEX.test(rawFrom) ? rawFrom : undefined;
  const currentTo = rawTo && DATE_REGEX.test(rawTo) ? rawTo : undefined;
  // Los días del filtro son días de México, no de UTC.
  const filterFrom = (currentFrom && mexicoDayStartIso(currentFrom)) || undefined;
  const filterTo = (currentTo && mexicoDayEndIso(currentTo)) || undefined;

  const page = parseAuditPage(sp.page);
  const basePath = `/dashboard/leagues/${league.slug}/audit`;
  const filters = {
    action: filterAction,
    entityType: filterEntityType,
    actorId: filterActorId,
    from: currentFrom,
    to: currentTo,
    q: filterQuery,
  };

  let query = supabase
    .from("audit_logs")
    .select("id, actor_id, action, entity_type, entity_id, metadata, created_at", { count: "exact" })
    .eq("league_id", league.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (filterAction) query = query.eq("action", filterAction);
  if (filterEntityType) query = query.eq("entity_type", filterEntityType);
  if (filterActorId) query = query.eq("actor_id", filterActorId);
  if (filterFrom) query = query.gte("created_at", filterFrom);
  if (filterTo) query = query.lte("created_at", filterTo);

  // La búsqueda de texto se aplica en memoria: con `q` se revisa un bloque grande y
  // se pagina después; sin `q` pagina la base.
  const offset = (page - 1) * AUDIT_PAGE_SIZE;
  const {
    data: logsData,
    error: logsError,
    count,
  } = await (filterQuery
    ? query.limit(AUDIT_SEARCH_LIMIT)
    : query.range(offset, offset + AUDIT_PAGE_SIZE - 1));

  // PGRST103: la página pedida queda fuera del total.
  if (logsError?.code === "PGRST103" && page > 1) {
    redirect(buildAuditPageHref(basePath, filters, 1));
  }

  if (logsError) {
    console.error("[league-audit] registros", { code: logsError.code, message: logsError.message });
    return (
      <section className="space-y-6">
        <PageHeader
          backHref={`/dashboard/leagues/${league.slug}`}
          backLabel="Volver a la liga"
          title="Auditoría"
          description={`Cambios hechos en ${league.name}`}
        />
        <AuditLogFilters
          currentAction={filterAction}
          currentEntityType={filterEntityType}
          currentActorId={filterActorId}
          currentFrom={currentFrom}
          currentTo={currentTo}
          slug={league.slug}
        />
        <EmptyState
          title="No se pudieron cargar los registros"
          description="Recarga la página para intentarlo de nuevo"
        />
      </section>
    );
  }

  const fetched = (logsData ?? []).map((log) => ({
    ...log,
    metadata: (log.metadata as Record<string, unknown>) ?? {},
  }));
  const matched = filterAuditLogsByQuery(fetched, filterQuery);
  const total = filterQuery ? matched.length : (count ?? matched.length);
  const logs = filterQuery ? matched.slice(offset, offset + AUDIT_PAGE_SIZE) : matched;
  if (page > 1 && logs.length === 0) redirect(buildAuditPageHref(basePath, filters, 1));
  // Con `q`: cuántos registros se revisaron cuando quedaron otros fuera.
  const searchedOnly = filterQuery && (count ?? 0) > fetched.length ? fetched.length : null;
  const actorIds = [
    ...new Set(logs.map((l) => l.actor_id).filter((id): id is string => id !== null)),
  ];
  let profilesMap = new Map<string, { full_name: string | null; display_name: string | null }>();

  if (actorIds.length > 0) {
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, full_name, display_name")
      .in("id", actorIds);
    if (profilesData) {
      profilesMap = new Map(
        profilesData.map((p) => [p.id, { full_name: p.full_name, display_name: p.display_name }])
      );
    }
  }

  const auditLogRows: AuditLogRow[] = logs.map((log) => {
    const profile = log.actor_id ? profilesMap.get(log.actor_id) : undefined;
    return {
      id: log.id,
      actor_id: log.actor_id,
      action: log.action,
      entity_type: log.entity_type,
      entity_id: log.entity_id,
      metadata: log.metadata,
      created_at: log.created_at,
      actorDisplayName: profile?.full_name ?? profile?.display_name ?? null,
    };
  });

  return (
    <section className="space-y-6">
      <PageHeader
        backHref={`/dashboard/leagues/${league.slug}`}
        backLabel="Volver a la liga"
        title="Auditoría"
        description={`Cambios hechos en ${league.name}`}
      />
      <AuditLogFilters
        currentAction={filterAction}
        currentEntityType={filterEntityType}
        currentActorId={filterActorId}
        currentFrom={currentFrom}
        currentTo={currentTo}
        currentQuery={filterQuery}
        slug={league.slug}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm tabular-nums text-gray-600">
          {formatCount(total, "registro", "registros")}
          {searchedOnly === null
            ? ""
            : ` · La búsqueda revisa solo los ${searchedOnly.toLocaleString("es-MX")} más recientes`}
        </p>
        <TextLink
          className="min-h-11 shrink-0 md:min-h-0"
          href={`/dashboard/leagues/${league.slug}/audit/export${
            (() => {
              const params = new URLSearchParams();
              if (filterAction) params.set("action", filterAction);
              if (filterEntityType) params.set("entityType", filterEntityType);
              if (filterActorId) params.set("actorId", filterActorId);
              if (currentFrom) params.set("from", currentFrom);
              if (currentTo) params.set("to", currentTo);
              if (filterQuery) params.set("q", filterQuery);
              const qs = params.toString();
              return qs ? `?${qs}` : "";
            })()
          }`}
        >
          Exportar CSV
        </TextLink>
      </div>
      {auditLogRows.length === 0 ? (
        <EmptyState
          title="Sin registros"
          description="No hay registros de auditoría que coincidan con los filtros seleccionados."
        />
      ) : (
        <AuditLogTable logs={auditLogRows} />
      )}
      <AuditPagination basePath={basePath} filters={filters} page={page} total={total} />
      {permissions.canManageAuditLogs ? <AuditRetentionForm leagueSlug={league.slug} /> : null}
    </section>
  );
}
