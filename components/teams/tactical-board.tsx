"use client";

import { useState } from "react";
import { Copy, Check, ListChecks, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export type TacticalPosition = {
  id: string;
  roleCode: string; // "POR", "DFI", "DFC", "DFD", "MCD", "MC", "MCO", "EI", "ED", "DC"
  label: string;
  top: number; // percentage from top (0-100)
  left: number; // percentage from left (0-100)
  playerId?: string | null;
};

export type FormationKey = "4-3-3" | "4-4-2" | "3-5-2" | "5-3-2" | "4-2-3-1";

export const FORMATIONS: Record<FormationKey, Array<Omit<TacticalPosition, "playerId">>> = {
  "4-3-3": [
    { id: "pos-1", roleCode: "POR", label: "Portero", top: 88, left: 50 },
    { id: "pos-2", roleCode: "LI", label: "Lateral izquierdo", top: 70, left: 16 },
    { id: "pos-3", roleCode: "DFC", label: "Defensa central", top: 74, left: 38 },
    { id: "pos-4", roleCode: "DFC", label: "Defensa central", top: 74, left: 62 },
    { id: "pos-5", roleCode: "LD", label: "Lateral derecho", top: 70, left: 84 },
    { id: "pos-6", roleCode: "MC", label: "Mediocentro", top: 48, left: 28 },
    { id: "pos-7", roleCode: "MCD", label: "Pivote", top: 56, left: 50 },
    { id: "pos-8", roleCode: "MC", label: "Mediocentro", top: 48, left: 72 },
    { id: "pos-9", roleCode: "EI", label: "Extremo izquierdo", top: 22, left: 20 },
    { id: "pos-10", roleCode: "DC", label: "Delantero centro", top: 16, left: 50 },
    { id: "pos-11", roleCode: "ED", label: "Extremo derecho", top: 22, left: 80 },
  ],
  "4-4-2": [
    { id: "pos-1", roleCode: "POR", label: "Portero", top: 88, left: 50 },
    { id: "pos-2", roleCode: "LI", label: "Lateral izquierdo", top: 70, left: 16 },
    { id: "pos-3", roleCode: "DFC", label: "Defensa central", top: 74, left: 38 },
    { id: "pos-4", roleCode: "DFC", label: "Defensa central", top: 74, left: 62 },
    { id: "pos-5", roleCode: "LD", label: "Lateral derecho", top: 70, left: 84 },
    { id: "pos-6", roleCode: "MI", label: "Medio izquierdo", top: 46, left: 16 },
    { id: "pos-7", roleCode: "MC", label: "Mediocentro", top: 50, left: 38 },
    { id: "pos-8", roleCode: "MC", label: "Mediocentro", top: 50, left: 62 },
    { id: "pos-9", roleCode: "MD", label: "Medio derecho", top: 46, left: 84 },
    { id: "pos-10", roleCode: "DC", label: "Delantero", top: 20, left: 38 },
    { id: "pos-11", roleCode: "DC", label: "Delantero", top: 20, left: 62 },
  ],
  "3-5-2": [
    { id: "pos-1", roleCode: "POR", label: "Portero", top: 88, left: 50 },
    { id: "pos-2", roleCode: "DFC", label: "Stopper izquierdo", top: 72, left: 24 },
    { id: "pos-3", roleCode: "LIB", label: "Líbero central", top: 75, left: 50 },
    { id: "pos-4", roleCode: "DFC", label: "Stopper derecho", top: 72, left: 76 },
    { id: "pos-5", roleCode: "CAR", label: "Carrilero izquierdo", top: 46, left: 14 },
    { id: "pos-6", roleCode: "MC", label: "Volante mixto", top: 52, left: 36 },
    { id: "pos-7", roleCode: "MCD", label: "Contención", top: 58, left: 50 },
    { id: "pos-8", roleCode: "MC", label: "Volante mixto", top: 52, left: 64 },
    { id: "pos-9", roleCode: "CAR", label: "Carrilero derecho", top: 46, left: 86 },
    { id: "pos-10", roleCode: "DC", label: "Delantero", top: 18, left: 38 },
    { id: "pos-11", roleCode: "DC", label: "Delantero", top: 18, left: 62 },
  ],
  "5-3-2": [
    { id: "pos-1", roleCode: "POR", label: "Portero", top: 88, left: 50 },
    { id: "pos-2", roleCode: "CAR", label: "Carrilero izquierdo", top: 66, left: 12 },
    { id: "pos-3", roleCode: "DFC", label: "Central izquierdo", top: 74, left: 30 },
    { id: "pos-4", roleCode: "LIB", label: "Líbero", top: 76, left: 50 },
    { id: "pos-5", roleCode: "DFC", label: "Central derecho", top: 74, left: 70 },
    { id: "pos-6", roleCode: "CAR", label: "Carrilero derecho", top: 66, left: 88 },
    { id: "pos-7", roleCode: "MC", label: "Medio", top: 48, left: 30 },
    { id: "pos-8", roleCode: "MCD", label: "Pivote", top: 52, left: 50 },
    { id: "pos-9", roleCode: "MC", label: "Medio", top: 48, left: 70 },
    { id: "pos-10", roleCode: "DC", label: "Delantero", top: 18, left: 38 },
    { id: "pos-11", roleCode: "DC", label: "Delantero", top: 18, left: 62 },
  ],
  "4-2-3-1": [
    { id: "pos-1", roleCode: "POR", label: "Portero", top: 88, left: 50 },
    { id: "pos-2", roleCode: "LI", label: "Lateral izquierdo", top: 70, left: 16 },
    { id: "pos-3", roleCode: "DFC", label: "Defensa central", top: 74, left: 38 },
    { id: "pos-4", roleCode: "DFC", label: "Defensa central", top: 74, left: 62 },
    { id: "pos-5", roleCode: "LD", label: "Lateral derecho", top: 70, left: 84 },
    { id: "pos-6", roleCode: "MCD", label: "Doble pivote", top: 56, left: 36 },
    { id: "pos-7", roleCode: "MCD", label: "Doble pivote", top: 56, left: 64 },
    { id: "pos-8", roleCode: "MI", label: "Mediapunta izquierdo", top: 34, left: 20 },
    { id: "pos-9", roleCode: "MCO", label: "Enganche", top: 32, left: 50 },
    { id: "pos-10", roleCode: "MD", label: "Mediapunta derecho", top: 34, left: 80 },
    { id: "pos-11", roleCode: "DC", label: "Centrodelantero", top: 14, left: 50 },
  ],
};

interface TacticalBoardProps {
  teamName: string;
  players: Array<{
    id: string;
    full_name: string;
    preferred_number?: number | null;
    preferred_position?: string | null;
  }>;
}

export function TacticalBoard({ teamName, players }: TacticalBoardProps) {
  const [formation, setFormation] = useState<FormationKey>("4-3-3");
  const [lineup, setLineup] = useState<Record<string, string>>({}); // positionId -> playerId
  const [copied, setCopied] = useState(false);
  const [activeSlot, setActiveSlot] = useState<string | null>(null);

  const playersMap = new Map(players.map((p) => [p.id, p]));
  const positions = FORMATIONS[formation];

  const handleAssignPlayer = (positionId: string, playerId: string) => {
    setLineup((prev) => {
      const next = { ...prev };
      // Remove player from other slot if already assigned
      Object.keys(next).forEach((key) => {
        if (next[key] === playerId) {
          delete next[key];
        }
      });
      if (playerId === "none") {
        delete next[positionId];
      } else {
        next[positionId] = playerId;
      }
      return next;
    });
    setActiveSlot(null);
  };

  const handleAutoFill = () => {
    const next: Record<string, string> = {};
    positions.forEach((pos, idx) => {
      if (players[idx]) {
        next[pos.id] = players[idx].id;
      }
    });
    setLineup(next);
  };

  const handleClear = () => {
    setLineup({});
  };

  const handleCopyLineup = () => {
    const lines = positions.map((pos) => {
      const playerId = lineup[pos.id];
      const player = playerId ? playersMap.get(playerId) : null;
      const numStr = player?.preferred_number != null ? `#${player.preferred_number} ` : "";
      return `• ${pos.roleCode}: ${numStr}${player?.full_name || "(Vacante)"}`;
    });

    const text = `⚽ *ALINEACIÓN TÁCTICA: ${teamName}*
📐 *Formación:* ${formation}
━━━━━━━━━━━━━━━━━━━━
${lines.join("\n")}
━━━━━━━━━━━━━━━━━━━━
_FutPro Manager · Pizarra Táctica de Director Técnico_`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200 pb-4 mb-4">
          <p className="text-xs text-gray-600">
            Diseña el parado táctico en cancha, asigna titulares por posición y compártelo.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAutoFill}
              className="h-11 gap-1.5 text-xs sm:h-9"
            >
              <ListChecks className="h-4 w-4" aria-hidden />
              Autocompletar
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClear}
              className="h-11 gap-1 text-xs sm:h-9"
            >
              <RotateCcw className="h-4 w-4" />
              Limpiar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleCopyLineup}
              className="h-11 gap-1.5 text-xs sm:h-9"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copiada
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copiar alineación
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Formation Selector Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="pr-2 text-xs font-medium text-gray-600">
            Esquema:
          </span>
          {(Object.keys(FORMATIONS) as FormationKey[]).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={formation === f}
              onClick={() => {
                setFormation(f);
                setLineup({});
              }}
              className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium tabular-nums transition-colors duration-150 sm:min-h-9 ${
                formation === f
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Football Pitch Container */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Visual Football Field */}
        <div className="lg:col-span-2">
          <div className="relative mx-auto aspect-[3/4] max-w-lg w-full rounded-xl border-4 border-emerald-900/60 bg-emerald-800 p-4 overflow-hidden select-none">
            {/* Pitch Markings */}
            <div className="absolute inset-4 border-2 border-white/40 rounded pointer-events-none" />
            {/* Center Circle */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-28 w-28 rounded-full border-2 border-white/40 pointer-events-none" />
            <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-white/40 pointer-events-none" />
            {/* Top Penalty Box */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 w-48 h-20 border-2 border-white/40 border-t-0 pointer-events-none" />
            <div className="absolute top-4 left-1/2 -translate-x-1/2 w-24 h-8 border-2 border-white/40 border-t-0 pointer-events-none" />
            {/* Bottom Penalty Box */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-48 h-20 border-2 border-white/40 border-b-0 pointer-events-none" />
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-24 h-8 border-2 border-white/40 border-b-0 pointer-events-none" />

            {/* Players on pitch */}
            {positions.map((pos) => {
              const assignedPlayerId = lineup[pos.id];
              const player = assignedPlayerId ? playersMap.get(assignedPlayerId) : null;
              const isSelected = activeSlot === pos.id;

              const description = player
                ? `${pos.label}: ${player.full_name}`
                : `${pos.label}, posición vacía`;

              return (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => setActiveSlot(pos.id)}
                  aria-label={description}
                  aria-pressed={isSelected}
                  title={description}
                  style={{
                    top: `${pos.top}%`,
                    left: `${pos.left}%`,
                    transform: "translate(-50%, -50%)",
                  }}
                  className={`group absolute flex w-16 cursor-pointer flex-col items-center focus-visible:outline-none sm:w-20 ${
                    isSelected ? "z-30" : "z-20"
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-xs font-semibold tabular-nums group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-white ${
                      player
                        ? "bg-zinc-950 text-white border-emerald-400"
                        : "bg-black/60 text-emerald-300 border-white/60 border-dashed"
                    } ${isSelected ? "ring-4 ring-emerald-400 ring-offset-2 ring-offset-zinc-900" : ""}`}
                  >
                    {player?.preferred_number != null ? (
                      `#${player.preferred_number}`
                    ) : (
                      <span className="text-xs font-medium">{pos.roleCode}</span>
                    )}
                  </span>
                  {/* Sin jugador queda invisible para que el círculo no salte al asignarlo */}
                  <span
                    className={`mt-1 max-w-full truncate rounded border border-white/20 bg-black/80 px-1 py-0.5 text-center text-[11px] font-medium leading-4 text-white sm:text-xs ${
                      player ? "" : "invisible"
                    }`}
                  >
                    {player ? player.full_name.split(" ")[0] : pos.roleCode}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Player Assignment Sidebar */}
        <div className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="mb-1 text-sm font-semibold text-gray-900">
              {activeSlot
                ? `Asignar para: ${positions.find((p) => p.id === activeSlot)?.label} (${
                    positions.find((p) => p.id === activeSlot)?.roleCode
                  })`
                : "Toca una posición"}
            </h3>
            {activeSlot ? (
              <p className="mb-4 text-xs text-gray-600">Selecciona el jugador que ocupará esta posición:</p>
            ) : null}

            {activeSlot ? (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => handleAssignPlayer(activeSlot, "none")}
                  className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-2 text-left text-xs text-gray-600 transition-colors duration-150 hover:bg-gray-100 hover:text-gray-900"
                >
                  <X className="h-4 w-4" aria-hidden />
                  Dejar posición vacía
                </button>
                {players.map((p) => {
                  const isAssigned = Object.values(lineup).includes(p.id);
                  const isAssignedToThis = lineup[activeSlot] === p.id;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleAssignPlayer(activeSlot, p.id)}
                      className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border p-3 text-left text-xs transition-colors duration-150 ${
                        isAssignedToThis
                          ? "bg-emerald-50 border-emerald-600 ring-1 ring-emerald-600 text-emerald-900 font-medium"
                          : isAssigned
                          ? "bg-gray-50 border-gray-200 text-gray-600 hover:text-gray-900"
                          : "bg-white border-gray-300 text-gray-900 hover:border-gray-400 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {p.preferred_number != null && (
                          <span className="text-xs tabular-nums text-gray-600">
                            #{p.preferred_number}
                          </span>
                        )}
                        <span className="truncate">{p.full_name}</span>
                      </div>
                      <span className="text-xs capitalize text-gray-600">
                        {p.preferred_position || ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-4 text-center text-xs text-gray-600">
                Aquí aparecerá la plantilla para elegir al jugador.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
