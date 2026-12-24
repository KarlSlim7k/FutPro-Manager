"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadErrorNotice } from "@/components/dashboard/load-error-notice";
import {
  CompetitionFigures,
  type CompetitionFiguresProps,
} from "@/components/dashboard/competition-figures";
import { MatchDistribution } from "@/components/dashboard/match-distribution";
import type { CompetitionSummary, RoundTrendItem } from "@/lib/dashboard/competition";

type Metric = "goals" | "matches";

const METRICS: Array<{ id: Metric; button: string; title: string; column: string }> = [
  { id: "goals", button: "Goles", title: "Goles por jornada", column: "Goles" },
  { id: "matches", button: "Partidos", title: "Partidos por jornada", column: "Partidos" },
];

function RoundBars({ rounds, metric }: { rounds: RoundTrendItem[]; metric: Metric }) {
  const valueOf = (round: RoundTrendItem) =>
    metric === "goals" ? round.goalsCount : round.matchesCount;
  const max = Math.max(...rounds.map(valueOf), 5);
  const { title, column } = METRICS.find((item) => item.id === metric)!;

  return (
    // El texto es HTML (12px reales). En columnas angostas las etiquetas van en
    // vertical para no encimarse ni provocar scroll horizontal.
    <div className="@container">
      <div className="flex h-[220px] flex-col sm:h-[280px]" aria-hidden>
        <div className="flex min-h-0 flex-1 flex-col pt-5">
          <div className="relative min-h-0 flex-1">
            <div className="absolute inset-0 flex flex-col justify-between">
              {[0, 1, 2, 3, 4].map((line) => (
                <div key={line} className="border-t border-gray-100" />
              ))}
            </div>
            <div className="absolute inset-0 flex gap-1">
              {rounds.map((round) => {
                const value = valueOf(round);
                const height = (value / max) * 100;
                return (
                  <div
                    key={round.key}
                    className="relative min-w-0 flex-1"
                    title={`${round.name}: ${value} ${column.toLowerCase()}`}
                  >
                    <span
                      className="absolute inset-x-0 mb-1 text-center text-xs tabular-nums text-gray-700"
                      style={{ bottom: `${height}%` }}
                    >
                      {value.toLocaleString("es-MX")}
                    </span>
                    <div
                      className="absolute bottom-0 left-1/2 w-full max-w-12 -translate-x-1/2 rounded-t-sm bg-emerald-600"
                      style={{ height: `${height}%` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="flex gap-1 border-t border-gray-200 pt-2">
          {rounds.map((round) => (
            <div
              key={round.key}
              className="flex min-w-0 flex-1 justify-center text-xs leading-4 text-gray-600"
              title={round.name}
            >
              <span className="rotate-180 whitespace-nowrap [writing-mode:vertical-rl] @min-[26rem]:rotate-0 @min-[26rem]:whitespace-normal @min-[26rem]:text-center @min-[26rem]:[overflow-wrap:anywhere] @min-[26rem]:[writing-mode:horizontal-tb]">
                {round.label}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">Jornada</th>
              <th scope="col">{column}</th>
            </tr>
          </thead>
          <tbody>
            {rounds.map((round) => (
              <tr key={round.key}>
                <th scope="row">{round.name}</th>
                <td>{valueOf(round)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export interface DashboardTrendsProps {
  /** `null` = la consulta de partidos falló: no se muestran cifras de partidos ni goles. */
  summary: CompetitionSummary | null;
  /** Total real de partidos cuando supera a los leídos. */
  truncated: boolean;
  yellowCards: number | null;
  redCards: number | null;
}

export function DashboardTrendsChart({
  summary,
  truncated,
  yellowCards,
  redCards,
}: DashboardTrendsProps) {
  const [metric, setMetric] = useState<Metric>("goals");
  const [leagueId, setLeagueId] = useState(summary?.defaultLeagueId ?? null);

  const leagues = summary?.leagues ?? [];
  const league = leagues.find((item) => item.id === leagueId) ?? leagues[0];
  const severalLeagues = leagues.length > 1;

  const figures: CompetitionFiguresProps["matches"] = summary
    ? {
        total: summary.totalMatches,
        completed: summary.statusCounts.completed,
        goals: summary.totalGoals,
        averageGoals: summary.averageGoalsPerMatch,
        truncated,
      }
    : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Competición</CardTitle>
        {summary && truncated ? (
          <p className="text-xs tabular-nums text-gray-600">
            Últimos {summary.totalMatches.toLocaleString("es-MX")} partidos
          </p>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-3 lg:col-span-2">
            {summary ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-medium text-gray-900">
                    {METRICS.find((item) => item.id === metric)!.title}
                  </h4>
                  <div
                    role="group"
                    aria-label="Dato de la gráfica"
                    className="flex gap-1 rounded-lg border border-gray-200 p-1"
                  >
                    {METRICS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={metric === item.id}
                        onClick={() => setMetric(item.id)}
                        className={`min-h-11 rounded-md px-3 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 sm:min-h-8 ${
                          metric === item.id
                            ? "bg-emerald-700 text-white"
                            : "text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        {item.button}
                      </button>
                    ))}
                  </div>
                </div>

                {severalLeagues ? (
                  <label className="flex items-center gap-2 text-xs font-medium text-gray-600">
                    Liga
                    <select
                      value={league?.id}
                      onChange={(event) => setLeagueId(event.target.value)}
                      className="min-h-11 min-w-0 max-w-full flex-1 rounded-lg border border-gray-200 bg-white px-3 text-sm font-normal text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 sm:min-h-9 sm:flex-none"
                    >
                      {leagues.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}

                {league ? (
                  <RoundBars rounds={league.rounds} metric={metric} />
                ) : (
                  <p className="text-sm text-gray-600">No hay jornadas registradas para graficar</p>
                )}
              </>
            ) : (
              <LoadErrorNotice title="No se pudo cargar la tendencia por jornada" className="p-4" />
            )}
          </div>

          <div className="border-t border-gray-200 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            {severalLeagues ? (
              <p className="mb-3 text-xs font-medium text-gray-600">Todas las ligas</p>
            ) : null}
            <CompetitionFigures matches={figures} yellowCards={yellowCards} redCards={redCards} />
          </div>
        </div>

        <div className="space-y-2 border-t border-gray-200 pt-4">
          {summary ? (
            <>
              <h4 className="text-sm font-medium tabular-nums text-gray-900">
                Distribución de partidos ({summary.totalMatches.toLocaleString("es-MX")})
              </h4>
              <MatchDistribution statusCounts={summary.statusCounts} />
            </>
          ) : (
            <LoadErrorNotice title="No se pudo cargar la distribución de partidos" className="p-4" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
