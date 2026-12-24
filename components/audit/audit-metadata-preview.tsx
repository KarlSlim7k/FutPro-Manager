import { ChevronDown } from "lucide-react";
import { describeAuditMetadata } from "@/components/audit/audit-metadata";

interface AuditMetadataPreviewProps {
  metadata: Record<string, unknown>;
}

export function AuditMetadataPreview({ metadata }: AuditMetadataPreviewProps) {
  const { facts, technical } = describeAuditMetadata(metadata);
  if (facts.length === 0 && technical.length === 0) {
    return <span className="text-xs text-gray-500">Sin detalles</span>;
  }
  return (
    <div className="text-xs">
      {facts.length > 0 ? (
        <dl className="space-y-0.5">
          {facts.map(({ label, value }) => (
            <div key={label} className="flex gap-1">
              <dt className="shrink-0 text-gray-500">{label}:</dt>
              <dd className="break-words text-gray-700">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {technical.length > 0 ? (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded text-gray-600 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 md:min-h-6 [&::-webkit-details-marker]:hidden">
            Datos técnicos
            <ChevronDown className="h-3.5 w-3.5 group-open:rotate-180" aria-hidden />
          </summary>
          <dl className="space-y-0.5">
            {technical.map(([key, value]) => (
              <div key={key} className="flex gap-1">
                <dt className="shrink-0 text-gray-500">{key}:</dt>
                <dd className="break-all text-gray-700">{value}</dd>
              </div>
            ))}
          </dl>
        </details>
      ) : null}
    </div>
  );
}
