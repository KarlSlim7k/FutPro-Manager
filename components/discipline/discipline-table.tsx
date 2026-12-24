"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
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
  const [actionError, setActionError] = useState<{ playerId: string; message: string } | null>(null);

  const handleToggle = (record: PlayerCardRecord) => {
    if (!canManage) return;
    setActionError(null);
    setLoadingPlayerId(record.playerId);

    const fail = (detail = "Revisa tu conexión e inténtalo de nuevo.") =>
      setActionError({
        playerId: record.playerId,
        message: `No se pudo ${record.isSuspended ? "habilitar" : "suspender"} a ${record.playerName}. ${detail}`,
      });

    startTransition(async () => {
      try {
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
        } else {
          fail(res.error);
        }
      } catch (error) {
        unstable_rethrow(error);
        fail();
      } finally {
        setLoadingPlayerId(null);
      }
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
    `inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums transition-colors duration-150 sm:min-h-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 ${
      active
        ? "border-emerald-700 bg-emerald-700 text-white"
        : "border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50"
    }`;

  const rowTint = (record: PlayerCardRecord) =>
    record.isSuspended ? "bg-red-50/50" : record.warningNotice ? "bg-amber-50/50" : "";

  const jersey = (record: PlayerCardRecord) =>
    record.jerseyNumber != null && (
      <span className="text-xs tabular-nums text-gray-600">#{record.jerseyNumber}</span>
    );

  const cardCount = (total: number, activeClass: string) => (
    <span
      className={`inline-flex h-6 min-w-6 items-center justify-center rounded border px-1 font-medium tabular-nums ${
        total > 0 ? activeClass : "border-gray-200 bg-white text-gray-900"
      }`}
    >
      {total}
    </span>
  );

  const yellowCount = (record: PlayerCardRecord) =>
    cardCount(record.yellowCardsTotal, "border-amber-300 bg-amber-100 text-amber-800");

  const redCount = (record: PlayerCardRecord) =>
    cardCount(record.redCardsTotal, "border-red-300 bg-red-100 text-red-800");

  const statusBadge = (record: PlayerCardRecord) =>
    record.isSuspended ? (
      <StatusBadge variant="danger" className="items-center gap-1.5 whitespace-nowrap">
        <AlertOctagon className="h-4 w-4" aria-hidden />
        Suspendido
      </StatusBadge>
    ) : record.warningNotice ? (
      <StatusBadge variant="warning" className="items-center gap-1.5 whitespace-nowrap">
        <ShieldAlert className="h-4 w-4" aria-hidden />
        Al límite (2/3)
      </StatusBadge>
    ) : (
      <StatusBadge variant="success" className="items-center gap-1.5 whitespace-nowrap">
        <CheckCircle2 className="h-4 w-4" aria-hidden />
        Habilitado
      </StatusBadge>
    );

  const cause = (record: PlayerCardRecord) =>
    record.suspensionReason || record.warningNotice || "Sin sanciones vigentes";

  const actionButton = (record: PlayerCardRecord, layout = "") => (
    <button
      type="button"
      disabled={loadingPlayerId === record.playerId}
      onClick={() => handleToggle(record)}
      aria-label={`${record.isSuspended ? "Indultar / habilitar" : "Suspender"} a ${record.playerName}`}
      className={`min-h-11 cursor-pointer whitespace-nowrap rounded-lg border bg-white px-3 py-1 text-xs font-medium transition-colors duration-150 md:min-h-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${layout} ${
        record.isSuspended
          ? "border-emerald-700 text-emerald-800 hover:bg-emerald-50 focus-visible:ring-emerald-700"
          : "border-red-300 text-red-800 hover:bg-red-50 focus-visible:ring-red-700"
      }`}
    >
      {loadingPlayerId === record.playerId ? (
        <Loader2 className="mx-auto h-4 w-4 animate-spin" aria-hidden />
      ) : record.isSuspended ? (
        "Indultar / habilitar"
      ) : (
        "Suspender"
      )}
    </button>
  );

  const errorNotice = (record: PlayerCardRecord) =>
    actionError?.playerId === record.playerId && (
      <p
        role="alert"
        className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-left text-xs font-medium text-red-800"
      >
        <AlertOctagon className="h-4 w-4 shrink-0" aria-hidden />
        {actionError.message}
      </p>
    );

  const emptyMessage = "No hay registros disciplinarios con los filtros actuales.";

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden />
          <input
            type="text"
            placeholder="Buscar por jugador o equipo..."
            aria-label="Buscar por jugador o equipo"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-11 w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs sm:h-9 text-gray-900 placeholder:text-gray-500 focus:border-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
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
            <AlertOctagon className="h-4 w-4" aria-hidden />
            Suspendidos ({records.filter((r) => r.isSuspended).length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType("warning")}
            aria-pressed={filterType === "warning"}
            className={filterButtonClass(filterType === "warning")}
          >
            <ShieldAlert className="h-4 w-4" aria-hidden />
            Al límite ({records.filter((r) => r.warningNotice && !r.isSuspended).length})
          </button>
        </div>
      </div>

      {/* Lista (móvil) */}
      <ul className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white md:hidden">
        {filtered.length === 0 ? (
          <li className="px-4 py-8 text-center text-xs text-gray-600">{emptyMessage}</li>
        ) : (
          filtered.map((record) => (
            <li key={record.playerId} className={`space-y-3 p-4 text-xs text-gray-600 ${rowTint(record)}`}>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {jersey(record)} {record.playerName}
                </p>
                <p className="text-emerald-800">{record.teamName}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-3">
                  <span className="flex items-center gap-1">Amarillas {yellowCount(record)}</span>
                  <span className="flex items-center gap-1">Rojas {redCount(record)}</span>
                </span>
                {statusBadge(record)}
              </div>
              <p>{cause(record)}</p>
              {canManage && actionButton(record, "w-full")}
              {errorNotice(record)}
            </li>
          ))
        )}
      </ul>

      {/* Tabla (md en adelante) */}
      <div className="hidden overflow-x-auto rounded-xl border border-gray-200 bg-white md:block">
        <table className="min-w-full divide-y divide-gray-200 bg-white text-left text-xs text-gray-700">
          <thead className="bg-gray-50 text-xs font-medium text-gray-600">
            <tr>
              <th className="px-4 py-3 font-medium">Jugador / equipo</th>
              <th className="px-4 py-3 text-center font-medium">Amarillas</th>
              <th className="px-4 py-3 text-center font-medium">Rojas</th>
              <th className="px-4 py-3 font-medium">Estado disciplinario</th>
              <th className="px-4 py-3 font-medium">Causa / observación</th>
              {canManage && <th className="px-4 py-3 text-right font-medium">Acción</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={canManage ? 6 : 5} className="px-4 py-8 text-center text-gray-600">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              filtered.map((record) => (
                <tr
                  key={record.playerId}
                  className={`transition-colors hover:bg-gray-50 ${rowTint(record)}`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 font-medium text-gray-900">
                      {jersey(record)}
                      {record.playerName}
                    </div>
                    <div className="text-xs text-emerald-800">{record.teamName}</div>
                  </td>
                  <td className="px-4 py-3 text-center">{yellowCount(record)}</td>
                  <td className="px-4 py-3 text-center">{redCount(record)}</td>
                  <td className="px-4 py-3">{statusBadge(record)}</td>
                  <td className="max-w-xs px-4 py-3 text-xs text-gray-600">{cause(record)}</td>
                  {canManage && (
                    <td className="space-y-2 px-4 py-3 text-right">
                      {actionButton(record)}
                      {errorNotice(record)}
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
