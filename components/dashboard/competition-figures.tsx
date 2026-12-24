import { cn } from "@/lib/utils";

export interface CompetitionFiguresProps {
  /** `null` = la consulta de partidos falló. */
  matches: {
    total: number;
    completed: number;
    goals: number;
    averageGoals: number;
    truncated: boolean;
  } | null;
  /** `null` = la consulta de esas tarjetas falló. */
  yellowCards: number | null;
  redCards: number | null;
}

const FAILED = "No se pudo cargar";

function Figure({
  label,
  value,
  context,
  swatch,
  children,
}: {
  label: string;
  value: string;
  context: string;
  swatch?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="min-w-0 lg:py-3 lg:first:pt-0 lg:last:pb-0">
      <dt className="flex items-center gap-1.5 text-xs font-medium text-gray-600">
        {swatch ? <span className={cn("h-3 w-2 rounded-xs", swatch)} aria-hidden /> : null}
        {label}
      </dt>
      <dd className="mt-1">
        <span className="block font-display text-2xl font-semibold tabular-nums text-gray-900">
          {value}
        </span>
        {children}
        <span className="block text-xs tabular-nums text-gray-600">{context}</span>
      </dd>
    </div>
  );
}

export function CompetitionFigures({ matches, yellowCards, redCards }: CompetitionFiguresProps) {
  const completionRate =
    matches && matches.total > 0 ? Math.round((matches.completed / matches.total) * 100) : 0;

  // Las tarjetas se cuentan sobre todos los partidos. El promedio solo vale si
  // los partidos finalizados también están completos (sin recorte).
  const cardsContext = (count: number | null) => {
    if (count === null) return FAILED;
    if (!matches || matches.truncated || matches.completed === 0) return "En todos los partidos";
    return `En todos los partidos · ${(count / matches.completed).toFixed(1)} por partido`;
  };

  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-1 lg:gap-0 lg:divide-y lg:divide-gray-200">
      <Figure
        label="Goles"
        value={matches ? matches.goals.toLocaleString("es-MX") : "—"}
        context={matches ? `${matches.averageGoals.toFixed(1)} por partido finalizado` : FAILED}
      />
      <Figure
        label="Avance del calendario"
        value={
          matches
            ? `${matches.completed.toLocaleString("es-MX")} de ${matches.total.toLocaleString("es-MX")}`
            : "—"
        }
        context={matches ? `${completionRate}% finalizado` : FAILED}
      >
        {matches ? (
          <span className="my-1 block h-1 overflow-hidden rounded-full bg-gray-200" aria-hidden>
            <span className="block h-full bg-emerald-600" style={{ width: `${completionRate}%` }} />
          </span>
        ) : null}
      </Figure>
      <Figure
        label="Tarjetas amarillas"
        value={yellowCards === null ? "—" : yellowCards.toLocaleString("es-MX")}
        context={cardsContext(yellowCards)}
        swatch={yellowCards ? "bg-amber-400" : "bg-gray-300"}
      />
      <Figure
        label="Tarjetas rojas"
        value={redCards === null ? "—" : redCards.toLocaleString("es-MX")}
        context={cardsContext(redCards)}
        swatch={redCards ? "bg-red-600" : "bg-gray-300"}
      />
    </dl>
  );
}
