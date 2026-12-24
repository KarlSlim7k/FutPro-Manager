"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, Trophy, Volleyball } from "lucide-react";
import { CardChip } from "@/components/matches/card-chip";
import { formatCount } from "@/lib/labels/plural";

interface RosterItem {
  id: string;
  player_id: string;
  jersey_number: number | null;
  player?: {
    full_name: string;
  };
}

interface MobileCedulaTabsProps {
  homeTeamName: string;
  awayTeamName: string;
  homeRoster: RosterItem[];
  awayRoster: RosterItem[];
  playerGoals: Record<string, number>;
  playerYellows: Record<string, number>;
  playerReds: Record<string, number>;
  leagueSlug: string;
  matchId: string;
}

export function MobileCedulaTabs({
  homeTeamName,
  awayTeamName,
  homeRoster,
  awayRoster,
  playerGoals,
  playerYellows,
  playerReds,
  leagueSlug,
  matchId,
}: MobileCedulaTabsProps) {
  const [activeTab, setActiveTab] = useState<"home" | "away">("home");

  const currentRoster = activeTab === "home" ? homeRoster : awayRoster;
  const currentTeam = activeTab === "home" ? homeTeamName : awayTeamName;

  return (
    <div className="space-y-4 md:hidden print:hidden">
      {/* Selector de equipo para Modo Cancha móvil */}
      <div className="flex rounded-xl bg-gray-900 p-1 text-white">
        <button
          type="button"
          onClick={() => setActiveTab("home")}
          aria-pressed={activeTab === "home"}
          className={`flex-1 min-h-11 rounded-lg px-2 py-2 text-xs sm:text-sm font-medium tabular-nums transition-colors duration-150 touch-manipulation active:scale-95 ${
            activeTab === "home"
              ? "bg-emerald-700 text-white"
              : "text-gray-300 hover:text-white"
          }`}
        >
          {homeTeamName} ({homeRoster.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("away")}
          aria-pressed={activeTab === "away"}
          className={`flex-1 min-h-11 rounded-lg px-2 py-2 text-xs sm:text-sm font-medium tabular-nums transition-colors duration-150 touch-manipulation active:scale-95 ${
            activeTab === "away"
              ? "bg-emerald-700 text-white"
              : "text-gray-300 hover:text-white"
          }`}
        >
          {awayTeamName} ({awayRoster.length})
        </button>
      </div>

      {/* Lista de Jugadores - Modo Cancha Alta Legibilidad */}
      <div className="rounded-xl border-2 border-gray-900 bg-white p-3 shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 pb-2 mb-2">
          <span className="text-sm font-medium text-gray-900">
            Plantilla: {currentTeam}
          </span>
          <span className="shrink-0 text-xs font-medium tabular-nums text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
            {formatCount(currentRoster.length, "jugador", "jugadores")}
          </span>
        </div>

        <div className="divide-y divide-gray-100 space-y-1">
          {currentRoster.map((item) => {
            const goals = playerGoals[item.player_id] ?? 0;
            const yellows = playerYellows[item.player_id] ?? 0;
            const reds = playerReds[item.player_id] ?? 0;

            return (
              <div
                key={item.id}
                className="flex items-center justify-between py-2 px-1 text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 border border-gray-300 text-xs font-medium tabular-nums text-gray-900">
                    {item.jersey_number ?? "-"}
                  </span>
                  <p className="truncate font-medium text-gray-900 text-sm">
                    {item.player?.full_name ?? "Sin nombre"}
                  </p>
                </div>

                {/* Badges de incidencias */}
                <div className="flex items-center gap-1.5 shrink-0 pl-2">
                  {goals > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium tabular-nums text-emerald-800">
                      <Volleyball className="h-4 w-4" aria-hidden />
                      <span className="sr-only">Goles:</span>
                      {goals}
                    </span>
                  )}
                  {yellows > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium tabular-nums text-amber-800">
                      <CardChip color="yellow" />
                      <span className="sr-only">Tarjetas amarillas:</span>
                      {yellows}
                    </span>
                  )}
                  {reds > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-xs font-medium tabular-nums text-rose-800">
                      <CardChip color="red" />
                      <span className="sr-only">Tarjetas rojas:</span>
                      {reds}
                    </span>
                  )}
                  {goals === 0 && yellows === 0 && reds === 0 && (
                    <span className="text-xs text-gray-500">-</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Barra de acción para árbitros, pegada justo encima de la navegación móvil (la nav ya cubre la safe area) */}
      <div className="sticky bottom-above-mobile-nav z-20 -mx-4 flex gap-2 border-t border-gray-200 bg-white/95 p-3 backdrop-blur-md">
        <Link
          href={`/dashboard/leagues/${leagueSlug}/matches/${matchId}/events`}
          className="flex flex-1 min-h-12 items-center justify-center gap-2 rounded-lg bg-gray-900 px-3 py-2 text-xs font-medium text-white shadow-md active:bg-gray-800 touch-manipulation"
        >
          <Activity className="h-4 w-4" aria-hidden />
          <span>Registrar eventos</span>
        </Link>
        <Link
          href={`/dashboard/leagues/${leagueSlug}/matches/${matchId}/result`}
          className="flex flex-1 min-h-12 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-medium text-white shadow-md active:bg-emerald-800 touch-manipulation"
        >
          <Trophy className="h-4 w-4" aria-hidden />
          <span>Capturar marcador</span>
        </Link>
      </div>
    </div>
  );
}
