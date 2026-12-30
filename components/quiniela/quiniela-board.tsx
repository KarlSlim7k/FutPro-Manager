"use client";

import { CheckCircle2, Info, Share2 } from "lucide-react";
import { PublicButton } from "@/components/public/public-button";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  calculatePredictionPoints,
  type PredictionEvaluation,
} from "@/lib/quiniela/quiniela-engine";
import {
  PREDICTIONS_EVENT,
  saveStoredPrediction,
  type SavedPrediction,
} from "@/lib/quiniela/quiniela-storage";
import { buildWhatsAppShareUrl } from "@/lib/social/share-formatter";
import { useStoredJson } from "@/lib/browser/use-stored-json";
import { formatMatchDateTime } from "@/lib/dates/format-match-date";

const emptyPredictions: Record<string, SavedPrediction> = {};

export interface QuinielaMatchItem {
  id: string;
  roundName?: string | null;
  scheduledAt: string | null;
  status: string;
  homeScore?: number | null;
  awayScore?: number | null;
  homeTeam: { id: string; name: string; logoUrl?: string | null };
  awayTeam: { id: string; name: string; logoUrl?: string | null };
}

interface QuinielaBoardProps {
  leagueSlug: string;
  leagueName: string;
  matches: QuinielaMatchItem[];
}

export function QuinielaBoard({
  leagueSlug,
  leagueName,
  matches,
}: QuinielaBoardProps) {
  const { value: predictions, hydrated: mounted } = useStoredJson(
    `futpro_quiniela_${leagueSlug}`, emptyPredictions, PREDICTIONS_EVENT
  );

  const handleScoreChange = (
    matchId: string,
    field: "home" | "away",
    valStr: string
  ) => {
    const val = parseInt(valStr, 10);
    const score = isNaN(val) ? 0 : Math.max(0, Math.min(val, 99));

    const current = predictions[matchId] || {
      matchId,
      homeScore: 0,
      awayScore: 0,
      updatedAt: new Date().toISOString(),
    };

    const newHome = field === "home" ? score : current.homeScore;
    const newAway = field === "away" ? score : current.awayScore;

    saveStoredPrediction(leagueSlug, matchId, newHome, newAway);
  };

  // Calculate user total points
  let totalUserPoints = 0;
  let exactHits = 0;

  for (const match of matches) {
    const pred = predictions[match.id];
    if (pred && match.status === "completed") {
      const evalResult = calculatePredictionPoints(
        { homeScore: pred.homeScore, awayScore: pred.awayScore },
        { status: match.status, homeScore: match.homeScore, awayScore: match.awayScore }
      );
      if (evalResult.points !== null) {
        totalUserPoints += evalResult.points;
        if (evalResult.isExact) exactHits += 1;
      }
    }
  }

  const handleShareMyQuiniela = () => {
    const filledCount = Object.keys(predictions).length;
    const lines = [
      `⚽ *Mi Quiniela para ${leagueName}* 🎯`,
      `Puntos acumulados: *${totalUserPoints} pts* (${exactHits} plenos)`,
      "",
    ];

    for (const m of matches.slice(0, 5)) {
      const p = predictions[m.id];
      if (p) {
        lines.push(`• ${m.homeTeam.name} *${p.homeScore} - ${p.awayScore}* ${m.awayTeam.name}`);
      }
    }

    if (filledCount > 5) {
      lines.push(`... y ${filledCount - 5} partidos más.`);
    }

    lines.push(`\n👉 ¡Arma tus pronósticos gratis aquí:`);
    lines.push(typeof window !== "undefined" ? window.location.href : "");

    const url = buildWhatsAppShareUrl(lines.join("\n"));
    window.open(url, "_blank");
  };

  const scoreInputClass =
    "pub-focus h-11 w-12 rounded-lg border border-pub-line-strong bg-pub-raised text-center font-display text-base font-semibold tabular-nums text-pub-ink disabled:opacity-75";

  return (
    <div className="space-y-6">
      {/* Disclaimer legal SEGOB */}
      <div className="flex items-start gap-3 rounded-2xl border border-pub-line bg-pub-card p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-pub-soft" strokeWidth={1.5} aria-hidden />
        <div className="space-y-1 text-sm leading-6">
          <p className="font-medium text-pub-ink">
            Quiniela recreativa comunitaria — 100% gratuita
          </p>
          <p className="text-pub-soft">
            Participa entre aficionados. No involucra apuestas en dinero ni azar mercantil conforme a la legislación de la SEGOB. Sistema de puntuación: 3 pts por acertar el marcador exacto, 1 pt por acertar el ganador/empate.
          </p>
        </div>
      </div>

      {/* Resumen del aficionado */}
      <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-pub-line bg-pub-line">
        <div className="bg-pub-card p-4 sm:p-5">
          <dt className="text-sm text-pub-soft">Tus puntos</dt>
          <dd className="mt-1 font-display text-3xl font-medium tabular-nums text-pub-accent">
            {totalUserPoints} <span className="text-base text-pub-soft">pts</span>
          </dd>
        </div>
        <div className="bg-pub-card p-4 sm:p-5">
          <dt className="text-sm text-pub-soft">Plenos exactos (3 pts)</dt>
          <dd className="mt-1 font-display text-3xl font-medium tabular-nums text-pub-ink">{exactHits}</dd>
        </div>
        <div className="bg-pub-card p-4 sm:p-5">
          <dt className="text-sm text-pub-soft">Pronósticos hechos</dt>
          <dd className="mt-1 font-display text-3xl font-medium tabular-nums text-pub-ink">
            {mounted ? Object.keys(predictions).length : 0} / {matches.length}
          </dd>
        </div>
      </dl>

      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-medium text-pub-ink">Partidos</h3>
        <PublicButton variant="secondary" size="sm" onClick={handleShareMyQuiniela}>
          <Share2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          Compartir
        </PublicButton>
      </div>

      {/* Tarjetas de partidos */}
      <div className="space-y-3">
        {matches.map((match) => {
          const saved = mounted ? predictions[match.id] : undefined;
          const hasPrediction = Boolean(saved);
          const pred = saved ?? { homeScore: 0, awayScore: 0 };
          const isCompleted = match.status === "completed";
          let evalResult: PredictionEvaluation | null = null;

          if (isCompleted && hasPrediction) {
            evalResult = calculatePredictionPoints(
              { homeScore: pred.homeScore, awayScore: pred.awayScore },
              { status: match.status, homeScore: match.homeScore, awayScore: match.awayScore }
            );
          }

          return (
            <div
              key={match.id}
              className="flex flex-col gap-4 rounded-2xl border border-pub-line bg-pub-card p-4 sm:p-5 md:flex-row md:items-center md:justify-between"
            >
              {/* Info de jornada y fecha */}
              <div className="min-w-[140px] space-y-1 text-sm text-pub-muted">
                <span className="block font-medium text-pub-ink">
                  {match.roundName ?? "Jornada"}
                </span>
                <span className="block">{formatMatchDateTime(match.scheduledAt)}</span>
                {isCompleted && (
                  <StatusBadge tone="inverse" variant="neutral">
                    Finalizado
                  </StatusBadge>
                )}
              </div>

              {/* Controles de pronóstico */}
              <div className="flex flex-1 items-center justify-center gap-3 sm:gap-6">
                {/* Local */}
                <div className="flex flex-1 items-center justify-end gap-2 text-right">
                  <span className="max-w-[120px] truncate text-sm font-medium text-pub-ink sm:max-w-[160px]">
                    {match.homeTeam.name}
                  </span>
                  {match.homeTeam.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={match.homeTeam.logoUrl}
                      alt=""
                      className="h-6 w-6 shrink-0 rounded object-contain"
                    />
                  ) : null}
                </div>

                {/* Marcador pronóstico */}
                <div className="flex shrink-0 items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="99"
                    aria-label={`Goles de ${match.homeTeam.name}`}
                    disabled={!mounted || isCompleted}
                    value={mounted ? pred.homeScore : 0}
                    onChange={(e) => handleScoreChange(match.id, "home", e.target.value)}
                    className={scoreInputClass}
                  />
                  <span className="text-sm text-pub-muted" aria-hidden>:</span>
                  <input
                    type="number"
                    min="0"
                    max="99"
                    aria-label={`Goles de ${match.awayTeam.name}`}
                    disabled={!mounted || isCompleted}
                    value={mounted ? pred.awayScore : 0}
                    onChange={(e) => handleScoreChange(match.id, "away", e.target.value)}
                    className={scoreInputClass}
                  />
                </div>

                {/* Visitante */}
                <div className="flex flex-1 items-center justify-start gap-2 text-left">
                  {match.awayTeam.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={match.awayTeam.logoUrl}
                      alt=""
                      className="h-6 w-6 shrink-0 rounded object-contain"
                    />
                  ) : null}
                  <span className="max-w-[120px] truncate text-sm font-medium text-pub-ink sm:max-w-[160px]">
                    {match.awayTeam.name}
                  </span>
                </div>
              </div>

              {/* Resultado real o estado del pronóstico */}
              <div className="flex min-w-[130px] items-center justify-between gap-2 text-right md:flex-col md:items-end md:justify-center">
                {isCompleted ? (
                  <>
                    <div className="text-sm text-pub-muted">
                      Oficial:{" "}
                      <span className="font-medium tabular-nums text-pub-ink">
                        {match.homeScore} - {match.awayScore}
                      </span>
                    </div>
                    {!hasPrediction ? null : evalResult?.isExact ? (
                      <StatusBadge tone="inverse" variant="success" className="gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden /> +3 pts (Exacto)
                      </StatusBadge>
                    ) : evalResult?.isOutcomeCorrect ? (
                      <StatusBadge tone="inverse" variant="info">
                        +1 pt (Acertó)
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone="inverse" variant="neutral">
                        0 pts
                      </StatusBadge>
                    )}
                  </>
                ) : hasPrediction ? (
                  <span className="text-xs text-pub-muted">Pronóstico guardado</span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
