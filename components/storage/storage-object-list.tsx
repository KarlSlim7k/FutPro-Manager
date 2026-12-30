"use client";

import { useState, useTransition } from "react";
import { deleteStorageObjectAction, type StorageObjectRow } from "@/app/dashboard/storage/actions";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatInstant } from "@/lib/dates/format-panel-date";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

const deleteButtonClassName =
  "min-h-11 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors duration-150 hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 disabled:opacity-50 md:min-h-0";

interface StorageObjectListProps {
  objects: StorageObjectRow[];
}

export function StorageObjectList({ objects }: StorageObjectListProps) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const { confirm, confirmDialog } = useConfirmDialog();

  async function handleDelete(obj: StorageObjectRow) {
    const confirmed = await confirm({
      message: `¿Eliminar de forma permanente "${obj.name}"? Esta acción queda auditada.`,
      confirmLabel: "Eliminar",
    });
    if (!confirmed) return;
    startTransition(async () => {
      const result = await deleteStorageObjectAction(obj.id);
      setFeedback((prev) => ({ ...prev, [obj.id]: result.message }));
    });
  }

  function renderDelete(obj: StorageObjectRow) {
    return (
      <>
        <button
          type="button"
          onClick={() => void handleDelete(obj)}
          disabled={isPending}
          aria-label={`Eliminar ${obj.name}`}
          className={deleteButtonClassName}
        >
          {isPending ? "…" : "Eliminar"}
        </button>
        {feedback[obj.id] ? (
          <span role="status" className="mt-1 block text-xs text-gray-600">
            {feedback[obj.id]}
          </span>
        ) : null}
      </>
    );
  }

  return (
    <>
      {/* Mobile Cards (< md): la ruta completa no cabe en una tabla. */}
      <ul className="space-y-2.5 md:hidden">
        {objects.map((o) => (
          <li key={o.id} className="rounded-xl border border-gray-200 bg-white p-3">
            <p className="break-all text-sm font-medium text-gray-900">
              {o.name.slice(o.name.lastIndexOf("/") + 1)}
            </p>
            <p className="mt-0.5 break-all font-mono text-xs text-gray-500">{o.name}</p>
            <p className="mt-1 text-xs tabular-nums text-gray-600">
              {formatBytes(o.size_bytes)} · {formatInstant(o.created_at, { dateStyle: "medium" })}
            </p>
            <div className="mt-2">{renderDelete(o)}</div>
          </li>
        ))}
      </ul>

      {/* Desktop Table (md+) */}
      <div className="hidden overflow-x-auto rounded-xl border border-gray-200 md:block">
        <table className="min-w-full divide-y divide-gray-200 bg-white text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-600">
            <tr>
              <th className="px-4 py-3 font-medium">Archivo</th>
              <th className="px-4 py-3 font-medium">Tipo</th>
              <th className="px-4 py-3 font-medium">Tamaño</th>
              <th className="px-4 py-3 font-medium">Subido</th>
              <th className="px-4 py-3 text-right font-medium">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700">
            {objects.map((o) => (
              <tr key={o.id}>
                <td className="max-w-xs px-4 py-3">
                  <span className="block truncate font-mono text-xs text-gray-900" title={o.name}>
                    {o.name}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs">{o.mime_type ?? "—"}</td>
                <td className="px-4 py-3 text-xs tabular-nums">{formatBytes(o.size_bytes)}</td>
                <td className="px-4 py-3 text-xs tabular-nums">
                  {formatInstant(o.created_at, { dateStyle: "medium" })}
                </td>
                <td className="px-4 py-3 text-right">{renderDelete(o)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {confirmDialog}
    </>
  );
}
