"use client";

import { useId, useState, useTransition } from "react";
import { updateLeagueStatusAction } from "@/app/dashboard/leagues/actions";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import { LEAGUE_STATUS_LABELS } from "@/lib/labels/status-labels";
import type { LeagueStatus } from "@/types/database";

const STATUS_OPTIONS: LeagueStatus[] = ["draft", "active", "inactive", "archived"];

interface LeagueStatusControlProps {
  leagueId: string;
  status: string;
}

export function LeagueStatusControl({ leagueId, status }: LeagueStatusControlProps) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  // La tarjeta móvil y la fila de la tabla montan el control: el id no puede repetirse.
  const selectId = useId();
  const { confirm, confirmDialog } = useConfirmDialog();

  async function handleChange(nextStatus: string) {
    if (nextStatus === status) return;
    const confirmed = await confirm({
      message: `¿Cambiar el estado de la liga a "${LEAGUE_STATUS_LABELS[nextStatus as LeagueStatus]}"? Esta acción queda registrada en auditoría.`,
      confirmLabel: "Cambiar estado",
      tone: "primary",
    });
    if (!confirmed) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await updateLeagueStatusAction(leagueId, nextStatus);
      setFeedback(result.message);
    });
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      <label className="sr-only" htmlFor={selectId}>
        Estado de la liga
      </label>
      <select
        id={selectId}
        value={status}
        disabled={isPending}
        onChange={(e) => void handleChange(e.target.value)}
        className="min-h-11 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 transition-colors duration-150 hover:border-gray-300 disabled:opacity-50 md:min-h-0"
      >
        {STATUS_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {LEAGUE_STATUS_LABELS[opt]}
          </option>
        ))}
      </select>
      {feedback ? <span role="status" className="text-xs text-gray-600">{feedback}</span> : null}
      {confirmDialog}
    </div>
  );
}
