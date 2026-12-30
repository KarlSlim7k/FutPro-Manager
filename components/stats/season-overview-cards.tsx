import type * as React from "react";
import type { SeasonOverviewMetrics } from "@/lib/stats/get-season-stats";

interface SeasonOverviewCardsProps {
  overview: SeasonOverviewMetrics;
}

function CardMark({ kind }: { kind: "yellow" | "red" }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-3.5 w-2.5 rounded-[2px] ${kind === "yellow" ? "bg-yellow-400" : "bg-red-500"}`}
    />
  );
}

function Metric({
  label,
  value,
  detail,
  mark,
}: {
  label: string;
  value: number | string;
  detail: string;
  mark?: React.ReactNode;
}) {
  return (
    <div className="bg-pub-card p-4 sm:p-5">
      <dt className="flex items-center gap-2 text-sm text-pub-soft">
        {mark}
        {label}
      </dt>
      <dd className="mt-1 font-display text-3xl font-medium tabular-nums text-pub-ink">{value}</dd>
      <dd className="mt-1 text-xs text-pub-muted">{detail}</dd>
    </div>
  );
}

/**
 * Cifras de la temporada: números simples. El amarillo y el rojo aparecen solo
 * como la marca pequeña de la tarjeta.
 */
export function SeasonOverviewCards({ overview }: SeasonOverviewCardsProps) {
  const hasCardData = overview.totalYellowCards > 0 || overview.totalRedCards > 0;

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-pub-line bg-pub-line sm:grid-cols-4">
      <Metric
        label="Goles totales"
        value={overview.totalGoals}
        detail={`${overview.goalsPerMatch} goles / partido`}
      />
      <Metric
        label="Partidos jugados"
        value={overview.completedMatches}
        detail={`de ${overview.totalMatches} programados`}
      />
      <Metric
        label="Amonestaciones"
        value={hasCardData ? overview.totalYellowCards : "—"}
        detail={hasCardData ? "Tarjetas amarillas" : "No disponible"}
        mark={<CardMark kind="yellow" />}
      />
      <Metric
        label="Expulsiones"
        value={hasCardData ? overview.totalRedCards : "—"}
        detail={hasCardData ? `${overview.cardsPerMatch} tarjetas / partido` : "No disponible"}
        mark={<CardMark kind="red" />}
      />
    </dl>
  );
}
