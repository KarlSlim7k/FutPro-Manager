import { Eyebrow } from "@/components/ui/eyebrow";
import { AuditActionBadge } from "@/components/audit/audit-action-badge";
import { AuditRecordCard } from "@/components/audit/audit-record-card";
import { AuditMetadataPreview } from "@/components/audit/audit-metadata-preview";
import { formatAuditEntityType } from "@/components/audit/audit-labels";
import { formatInstant } from "@/lib/dates/format-panel-date";

export interface GlobalAuditRow {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  actorDisplayName: string | null;
  leagueName: string | null;
  leagueSlug: string | null;
}

function formatDateTime(value: string): string {
  return formatInstant(value, { dateStyle: "medium", timeStyle: "short" });
}

function getActorLabel(log: GlobalAuditRow): string {
  if (log.actorDisplayName) return log.actorDisplayName;
  if (log.actor_id) return `Usuario ${log.actor_id.slice(0, 8)}`;
  return "Sistema";
}

export function GlobalAuditTable({ logs }: { logs: GlobalAuditRow[] }) {
  return (
    <>
      <ul className="space-y-2 md:hidden">
        {logs.map((log) => (
          <AuditRecordCard
            key={log.id}
            action={log.action}
            date={formatDateTime(log.created_at)}
            summary={[getActorLabel(log), formatAuditEntityType(log.entity_type), log.leagueName]
              .filter(Boolean)
              .join(" · ")}
          >
            {Object.keys(log.metadata).length > 0 ? (
              <AuditMetadataPreview metadata={log.metadata} />
            ) : null}
          </AuditRecordCard>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-lg border border-gray-200 md:block">
        <table className="min-w-full divide-y divide-gray-200 bg-white text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left">
              <th className="px-4 py-3"><Eyebrow as="span">Fecha y hora</Eyebrow></th>
              <th className="px-4 py-3"><Eyebrow as="span">Liga</Eyebrow></th>
              <th className="px-4 py-3"><Eyebrow as="span">Usuario</Eyebrow></th>
              <th className="px-4 py-3"><Eyebrow as="span">Acción</Eyebrow></th>
              <th className="px-4 py-3"><Eyebrow as="span">Entidad</Eyebrow></th>
              <th className="px-4 py-3"><Eyebrow as="span">Detalles</Eyebrow></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-gray-500">{formatDateTime(log.created_at)}</td>
                <td className="px-4 py-3">{log.leagueName ?? "—"}</td>
                <td className="px-4 py-3">{getActorLabel(log)}</td>
                <td className="px-4 py-3"><AuditActionBadge action={log.action} /></td>
                <td className="px-4 py-3">{formatAuditEntityType(log.entity_type)}</td>
                <td className="max-w-xs px-4 py-3"><AuditMetadataPreview metadata={log.metadata} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
