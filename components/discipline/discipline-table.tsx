"use client";

import { useState, useTransition } from "react";
import { AlertOctagon, CheckCircle2, ShieldAlert, Search, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import type { PlayerCardRecord } from "@/lib/discipline/discipline-engine";
import { togglePlayerSuspensionAction } from "@/app/dashboard/leagues/[slug]/seasons/[seasonSlug]/discipline/actions";

interface DisciplineTableProps {
  leagueSlug: string;
  seasonSlug: string;
  initialRecords: PlayerCardRecord[];
  canManage: boolean;
}

export function DisciplineTable({
  leagueSlug,
  seasonSlug,
  initialRecords,
  canManage,
}: DisciplineTableProps) {
  const [records, setRecords] = useState(initialRecords);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"all" | "suspended" | "warning">("all");
  const [, startTransition] = useTransition();
  const [loadingPlayerId, setLoadingPlayerId] = useState<string | null>(null);

  const handleToggle = (record: PlayerCardRecord) => {
    if (!canManage) return;
    setLoadingPlayerId(record.playerId);

    startTransition(async () => {
      const res = await togglePlayerSuspensionAction(
        leagueSlug,
        seasonSlug,
        record.playerId,
        record.isSuspended ? "suspended" : "active"
      );

      if (res.success) {
        setRecords((prev) =>
          prev.map((r) =>
            r.playerId === record.playerId
              ? {
                  ...r,
                  isSuspended: !r.isSuspended,
                  suspensionReason: !r.isSuspended
                    ? "Suspensión administrativa activa"
                    : undefined,
                }
              : r
          )
        );
      }
      setLoadingPlayerId(null);
    });
  };

  const filtered = records.filter((r) => {
    const matchesSearch =
      r.playerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.teamName.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;
    if (filterType === "suspended") return r.isSuspended;
    if (filterType === "warning") return !!r.warningNotice && !r.isSuspended;
    return true;
  });

  const filterButtonClass = (active: boolean) =>
    `inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 ${
      active
        ? "border-emerald-700 bg-emerald-700 text-white"
        : "border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50"
    }`;

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" aria-hidden />
          <input
            type="text"
            placeholder="Buscar por jugador o equipo..."
            aria-label="Buscar por jugador o equipo"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-gray-900 placeholder:text-gray-500 focus:border-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          />
        </div>

        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <button
            type="button"
            onClick={() => setFilterType("all")}
            aria-pressed={filterType === "all"}
            className={filterButtonClass(filterType === "all")}
          >
            Todos ({records.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType("suspended")}
            aria-pressed={filterType === "suspended"}
            className={filterButtonClass(filterType === "suspended")}
          >
            <AlertOctagon className="h-3.5 w-3.5" aria-hidden />
            Suspendidos ({records.filter((r) => r.isSuspended).length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType("warning")}
            aria-pressed={filterType === "warning"}
            className={filterButtonClass(filterType === "warning")}
          >
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
            Al límite ({records.filter((r) => r.warningNotice && !r.isSuspended).length})
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 bg-white text-left text-xs text-gray-700">
          <thead className="bg-gray-50 text-xs font-semibold uppercase text-gray-600">
            <tr>
              <th className="px-4 py-3">Jugador / Equipo</th>
              <th className="px-4 py-3 text-center">Amarillas</th>
              <th className="px-4 py-3 text-center">Rojas</th>
              <th className="px-4 py-3">Estatus Disciplinario</th>
              <th className="px-4 py-3">Causa / Observación</th>
              {canManage && <th className="px-4 py-3 text-right">Acción</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 font-medium">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={canManage ? 6 : 5} className="px-4 py-8 text-center text-gray-600">
                  No hay registros disciplinarios con los filtros actuales.
                </td>
              </tr>
            ) : (
              filtered.map((record) => (
                <tr
                  key={record.playerId}
                  className={`transition-colors hover:bg-gray-50 ${
                    record.isSuspended ? "bg-red-50/50" : record.warningNotice ? "bg-amber-50/50" : ""
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 font-bold text-gray-900">
                      {record.jerseyNumber && (
                        <span className="font-mono text-[10px] text-gray-600">
                          #{record.jerseyNumber}
                        </span>
                      )}
                      {record.playerName}
                    </div>
                    <div className="text-[11px] text-emerald-800">{record.teamName}</div>
                  </td>

                  <td className="px-4 py-3 text-center font-bold">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded border border-amber-300 bg-amber-100 font-mono text-amber-800">
                      {record.yellowCardsTotal}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-center font-bold">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded border border-red-300 bg-red-100 font-mono text-red-800">
                      {record.redCardsTotal}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    {record.isSuspended ? (
                      <StatusBadge variant="danger" className="items-center gap-1.5 font-bold">
                        <AlertOctagon className="h-3.5 w-3.5" aria-hidden />
                        SUSPENDIDO
                      </StatusBadge>
                    ) : record.warningNotice ? (
                      <StatusBadge variant="warning" className="items-center gap-1.5 font-bold">
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
                        AL LÍMITE (2/3)
                      </StatusBadge>
                    ) : (
                      <StatusBadge variant="success" className="items-center gap-1.5 font-bold">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                        HABILITADO
                      </StatusBadge>
                    )}
                  </td>

                  <td className="max-w-xs truncate px-4 py-3 text-xs text-gray-600">
                    {record.suspensionReason || record.warningNotice || "Sin sanciones vigentes"}
                  </td>

                  {canManage && (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={loadingPlayerId === record.playerId}
                        onClick={() => handleToggle(record)}
                        aria-label={`${record.isSuspended ? "Indultar / Habilitar" : "Suspender"} a ${record.playerName}`}
                        className={`cursor-pointer rounded-lg border bg-white px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                          record.isSuspended
                            ? "border-emerald-700 text-emerald-800 hover:bg-emerald-50 focus-visible:ring-emerald-700"
                            : "border-red-300 text-red-800 hover:bg-red-50 focus-visible:ring-red-700"
                        }`}
                      >
                        {loadingPlayerId === record.playerId ? (
                          <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin" aria-hidden />
                        ) : record.isSuspended ? (
                          "Indultar / Habilitar"
                        ) : (
                          "Suspender"
                        )}
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
