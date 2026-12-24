import { Eyebrow } from "@/components/ui/eyebrow";
import { AuditActionBadge } from "@/components/audit/audit-action-badge";
import { AuditRecordCard } from "@/components/audit/audit-record-card";
import { AuditMetadataPreview } from "@/components/audit/audit-metadata-preview";
import { formatAuditEntityType } from "@/components/audit/audit-labels";
import { formatInstant } from "@/lib/dates/format-panel-date";

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  actorDisplayName: string | null;
}

interface AuditLogTableProps {
  logs: AuditLogRow[];
}

function formatDateTime(value: string): string {
  return formatInstant(value, { dateStyle: "medium", timeStyle: "short" });
}

function getActorLabel(log: AuditLogRow): string {
  if (log.actorDisplayName) return log.actorDisplayName;
  if (log.actor_id) return `Usuario ${log.actor_id.slice(0, 8)}`;
  return "Sistema";
}

function getEntityIdLabel(entityId: string | null): string {
  if (!entityId) return "—";
  return `${entityId.slice(0, 8)}…`;
}

export function AuditLogTable({ logs }: AuditLogTableProps) {
  return (
    <>
      {/* Mobile card layout */}
      <ul className="space-y-2 md:hidden">
        {logs.map((log) => (
          <AuditRecordCard
            key={log.id}
            action={log.action}
            date={formatDateTime(log.created_at)}
            summary={`${getActorLabel(log)} · ${formatAuditEntityType(log.entity_type)}`}
          >
            {log.entity_id || Object.keys(log.metadata).length > 0 ? (
              <>
                {log.entity_id ? (
                  <p className="text-xs">
                    <span className="text-gray-600">ID de entidad:</span>{" "}
                    <span className="font-mono">{getEntityIdLabel(log.entity_id)}</span>
                  </p>
                ) : null}
                <AuditMetadataPreview metadata={log.metadata} />
              </>
            ) : null}
          </AuditRecordCard>
        ))}
      </ul>

      {/* Desktop table layout */}
      <div className="hidden overflow-x-auto rounded-lg border border-gray-200 md:block">
        <table className="min-w-full divide-y divide-gray-200 bg-white text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left">
              <th className="px-4 py-3"><Eyebrow as="span">Fecha y hora</Eyebrow></th>
              <th className="px-4 py-3"><Eyebrow as="span">Usuario</Eyebrow></th>
              <th className="px-4 py-3"><Eyebrow as="span">Acción</Eyebrow></th>
              <th className="px-4 py-3"><Eyebrow as="span">Entidad</Eyebrow></th>
              <th className="px-4 py-3"><Eyebrow as="span">ID de entidad</Eyebrow></th>
              <th className="px-4 py-3"><Eyebrow as="span">Detalles</Eyebrow></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-gray-500">{formatDateTime(log.created_at)}</td>
                <td className="px-4 py-3">{getActorLabel(log)}</td>
                <td className="px-4 py-3"><AuditActionBadge action={log.action} /></td>
                <td className="px-4 py-3">{formatAuditEntityType(log.entity_type)}</td>
                <td className="px-4 py-3 font-mono text-xs">{getEntityIdLabel(log.entity_id)}</td>
                <td className="px-4 py-3 max-w-xs"><AuditMetadataPreview metadata={log.metadata} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
