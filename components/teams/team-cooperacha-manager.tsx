"use client";

import { useState } from "react";
import { Check, Copy, CheckCircle2, Clock, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/labels/plural";

export type CooperachaPlayer = {
  id: string;
  name: string;
  jerseyNumber?: number | null;
  paid: boolean;
  amountPaid: number;
};

interface TeamCooperachaManagerProps {
  teamName: string;
  players: Array<{ id: string; full_name: string; preferred_number?: number | null }>;
}

export function TeamCooperachaManager({ teamName, players }: TeamCooperachaManagerProps) {
  const [concept, setConcept] = useState("Arbitraje del fin de semana");
  const [targetAmount, setTargetAmount] = useState(600);
  const [feePerPlayer, setFeePerPlayer] = useState(50);
  const [copied, setCopied] = useState(false);

  const [playerList, setPlayerList] = useState<CooperachaPlayer[]>(
    players.map((p) => ({
      id: p.id,
      name: p.full_name,
      jerseyNumber: p.preferred_number,
      paid: false,
      amountPaid: 0,
    }))
  );

  const togglePaid = (id: string) => {
    setPlayerList((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const nextPaid = !p.paid;
          return {
            ...p,
            paid: nextPaid,
            amountPaid: nextPaid ? feePerPlayer : 0,
          };
        }
        return p;
      })
    );
  };

  const updateAmount = (id: string, amount: number) => {
    setPlayerList((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return {
            ...p,
            paid: amount > 0,
            amountPaid: amount,
          };
        }
        return p;
      })
    );
  };

  const totalCollected = playerList.reduce((sum, p) => sum + p.amountPaid, 0);
  const paidCount = playerList.filter((p) => p.paid).length;
  const pendingCount = playerList.length - paidCount;
  const difference = totalCollected - targetAmount;

  const handleCopyReport = () => {
    const paidList = playerList.filter((p) => p.paid);
    const pendingList = playerList.filter((p) => !p.paid);

    const text = `💰 *Control de Cooperacha - ${teamName}*
📌 *Concepto:* ${concept}
🎯 *Meta a cubrir:* $${targetAmount} MXN ($${feePerPlayer} c/u)
💵 *Recaudado:* $${totalCollected} MXN ${
      difference >= 0 ? `(¡Meta cubierta! Sobrante: +$${difference})` : `(Faltan: $${Math.abs(difference)} MXN)`
    }

✅ *Pagaron (${paidList.length}):*
${paidList.map((p, i) => `${i + 1}. ${p.name} ($${p.amountPaid})`).join("\n") || "Ninguno todavía"}

⏳ *Pendientes (${pendingList.length}):*
${pendingList.map((p, i) => `${i + 1}. ${p.name} ($${feePerPlayer})`).join("\n") || "¡Todos al corriente! 🎉"}

_FutPro Manager · Control de Club_`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const amountInput = (player: CooperachaPlayer) => (
    <input
      type="number"
      aria-label={`Monto aportado por ${player.name}`}
      value={player.amountPaid}
      onChange={(e) => updateAmount(player.id, Number(e.target.value))}
      className="h-11 w-20 rounded-lg border border-gray-300 bg-white px-2 py-1 text-right text-xs tabular-nums text-gray-900 sm:h-8 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
    />
  );

  const paidButton = (player: CooperachaPlayer) => (
    <button
      type="button"
      onClick={() => togglePaid(player.id)}
      className={`min-h-11 cursor-pointer whitespace-nowrap rounded-lg px-3 py-1 text-xs font-medium transition-colors duration-150 sm:min-h-8 ${
        player.paid
          ? "border border-gray-300 bg-white text-gray-900 hover:bg-gray-50"
          : "bg-emerald-700 text-white hover:bg-emerald-800"
      }`}
    >
      {player.paid ? "Desmarcar" : "Marcar pagado"}
    </button>
  );

  return (
    <div className="space-y-6">
      {/* Configuration Header Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200 pb-4 mb-6">
          <div className="flex items-center gap-2.5">
            <Wallet className="h-5 w-5 shrink-0 text-gray-500" aria-hidden />
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Cooperacha y finanzas</h2>
              <p className="text-xs text-gray-600">
                Control semanal de cobro de arbitraje, hidratación y cuotas de jugadores.
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handleCopyReport}
            className="h-11 gap-2 text-xs sm:h-9"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copiado para WhatsApp
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copiar reporte para WhatsApp
              </>
            )}
          </Button>
        </div>

        {/* Inputs row */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="cooperacha-concept" className="mb-1 block text-xs font-medium text-gray-600">
              Concepto del gasto
            </label>
            <input
              id="cooperacha-concept"
              type="text"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label htmlFor="cooperacha-target" className="mb-1 block text-xs font-medium text-gray-600">
              Total a pagar ($ MXN)
            </label>
            <input
              id="cooperacha-target"
              type="number"
              value={targetAmount}
              onChange={(e) => setTargetAmount(Number(e.target.value))}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label htmlFor="cooperacha-fee" className="mb-1 block text-xs font-medium text-gray-600">
              Cuota sugerida por jugador ($)
            </label>
            <input
              id="cooperacha-fee"
              type="number"
              value={feePerPlayer}
              onChange={(e) => setFeePerPlayer(Number(e.target.value))}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
        </div>

        {/* Financial Progress Bar */}
        <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
            <span className="font-medium text-gray-600">Progreso de recaudación</span>
            <span className="font-display text-2xl font-semibold tabular-nums text-gray-900">
              <span
                className={
                  totalCollected > 0
                    ? difference >= 0 ? "text-emerald-700" : "text-amber-700"
                    : "text-gray-900"
                }
              >
                ${totalCollected}
              </span>{" "}
              / ${targetAmount} MXN
            </span>
          </div>

          <div className="h-3 w-full rounded-full bg-gray-200 overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-150 ${
                difference >= 0 ? "bg-emerald-600" : "bg-amber-500"
              }`}
              style={{
                width: `${Math.min(100, targetAmount > 0 ? (totalCollected / targetAmount) * 100 : 0)}%`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs tabular-nums text-gray-600">
            <span className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                {formatCount(paidCount, "pagó", "pagaron")}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4" aria-hidden />
                {formatCount(pendingCount, "pendiente", "pendientes")}
              </span>
            </span>
            <span>
              {difference >= 0 ? (
                <strong className="font-medium text-emerald-700">Arbitraje cubierto al 100%</strong>
              ) : (
                <strong className="font-medium text-amber-700">Faltan ${Math.abs(difference)} MXN</strong>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Players Collection Table */}
      <ul className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm md:hidden">
        {playerList.length === 0 ? (
          <li className="px-4 py-8 text-center text-xs text-gray-600">
            No hay jugadores registrados en la plantilla del club.
          </li>
        ) : (
          playerList.map((player) => (
            <li key={player.id} className={`space-y-2 p-4 ${player.paid ? "bg-emerald-50" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 text-sm font-medium text-gray-900">
                  {player.jerseyNumber != null && (
                    <span className="mr-2 text-xs tabular-nums text-gray-600">#{player.jerseyNumber}</span>
                  )}
                  {player.name}
                </p>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${
                    player.paid ? "text-emerald-800" : "text-amber-800"
                  }`}
                >
                  {player.paid ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden />
                  ) : (
                    <Clock className="h-4 w-4" aria-hidden />
                  )}
                  {player.paid ? "Pagado" : "Pendiente"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs text-gray-600">
                  Monto ($)
                  {amountInput(player)}
                </span>
                {paidButton(player)}
              </div>
            </li>
          ))
        )}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm md:block">
        <table className="min-w-full divide-y divide-gray-200 text-left text-xs text-gray-700">
          <thead className="bg-gray-50 text-xs font-medium text-gray-600">
            <tr>
              <th className="px-4 py-3 font-medium">Jugador</th>
              <th className="px-4 py-3 text-center font-medium">Estado</th>
              <th className="px-4 py-3 text-right font-medium">Monto aportado</th>
              <th className="px-4 py-3 text-right font-medium">Acción rápida</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {playerList.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                  No hay jugadores registrados en la plantilla del club.
                </td>
              </tr>
            ) : (
              playerList.map((player) => (
                <tr
                  key={player.id}
                  className={`transition-colors ${
                    player.paid ? "bg-emerald-50 hover:bg-emerald-100/60" : "hover:bg-gray-50"
                  }`}
                >
                  <td className="px-4 py-3 font-medium text-gray-900">
                    <div className="flex items-center gap-2">
                      {player.jerseyNumber != null && (
                        <span className="text-xs tabular-nums text-gray-600">
                          #{player.jerseyNumber}
                        </span>
                      )}
                      <span>{player.name}</span>
                    </div>
                  </td>

                  <td className="px-4 py-3 text-center">
                    {player.paid ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 border border-emerald-200">
                        <CheckCircle2 className="h-4 w-4" aria-hidden />
                        Pagado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
                        Pendiente
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3 text-right tabular-nums">
                    {amountInput(player)}
                  </td>

                  <td className="px-4 py-3 text-right">
                    {paidButton(player)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
