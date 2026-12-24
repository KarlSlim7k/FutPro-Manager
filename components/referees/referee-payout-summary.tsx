"use client";

import { useState } from "react";
import { Wallet, ChevronDown, ChevronUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { RefereeEarningsSummary } from "@/lib/referees/referee-fees";
import { MATCH_OFFICIAL_ROLE_LABELS } from "@/types/database";

interface RefereePayoutSummaryProps {
  summary: RefereeEarningsSummary;
}

function formatPesos(amount: number): string {
  return `$${amount.toLocaleString("es-MX")} MXN`;
}

export function RefereePayoutSummary({ summary }: RefereePayoutSummaryProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <Card className="space-y-4">
      <div className="flex flex-col gap-3 border-b border-gray-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Estimación de honorarios</h3>
            <p className="text-xs text-gray-600">
              Cálculo con la tarifa de referencia. No es un monto cobrado ni confirmado.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg text-xs font-medium text-emerald-700 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
        >
          <span>{isExpanded ? "Ocultar desglose" : "Ver desglose por partido"}</span>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden />
          )}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
          <span className="text-xs font-medium text-gray-600">
            Partidos asignados
          </span>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-gray-900">{summary.totalMatches}</p>
          <span className="text-xs text-gray-600">Incluye los que aún no se juegan</span>
        </div>

        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
          <span className="text-xs font-medium text-gray-600">
            Partidos arbitrados
          </span>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-gray-900">{summary.refereedMatches}</p>
          <span className="text-xs text-gray-600">Finalizados o en juego</span>
        </div>

        <div className="col-span-2 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:col-span-1">
          <span className="text-xs font-medium text-gray-600">
            Importe estimado
          </span>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-gray-900">
            {formatPesos(summary.estimatedTotal)}
          </p>
          <span className="text-xs text-gray-600">
            Suma de los partidos arbitrados, según la tarifa de referencia
          </span>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-2 border-t border-gray-200 pt-3">
          <span className="mb-2 block text-xs font-medium text-gray-600">
            Detalle por partido (importes estimados)
          </span>
          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {summary.assignments.length === 0 ? (
              <p className="text-xs text-gray-600">No hay partidos registrados aún.</p>
            ) : (
              summary.assignments.map((item) => (
                <div
                  key={item.matchId}
                  className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <span className="break-words font-medium text-gray-900">
                      {item.homeTeamName} vs {item.awayTeamName}
                    </span>
                    <div className="text-xs text-gray-600">
                      {item.roundName || "Partido"} · Función:{" "}
                      <strong className="font-medium text-gray-900">
                        {MATCH_OFFICIAL_ROLE_LABELS[item.role]}
                      </strong>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="text-sm font-medium tabular-nums text-gray-900">
                      {formatPesos(item.feeAmount)}
                    </span>
                    <div className="text-xs text-gray-600">
                      {item.counted ? "Estimado" : "Aún no cuenta"}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
