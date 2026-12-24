import type { StatusCounts } from "@/lib/dashboard/competition";

const SEGMENTS: Array<{ key: keyof StatusCounts; label: string; color: string }> = [
  { key: "completed", label: "Finalizados", color: "bg-emerald-600" },
  { key: "inProgress", label: "En juego", color: "bg-emerald-300" },
  { key: "overdue", label: "Sin resultado", color: "bg-gray-600" },
  { key: "upcoming", label: "Por jugar", color: "bg-gray-300" },
  { key: "postponed", label: "Pospuestos", color: "bg-gray-400" },
  { key: "cancelled", label: "Cancelados", color: "bg-gray-800" },
];

export function MatchDistribution({ statusCounts }: { statusCounts: StatusCounts }) {
  const segments = SEGMENTS.filter((segment) => statusCounts[segment.key] > 0);
  if (segments.length === 0) {
    return <p className="text-sm text-gray-600">Aún no hay partidos</p>;
  }

  return (
    <div className="space-y-2">
      <div className="flex h-3 w-full gap-px overflow-hidden rounded-full" aria-hidden>
        {segments.map((segment) => (
          <div
            key={segment.key}
            className={segment.color}
            style={{ flexGrow: statusCounts[segment.key], flexBasis: 0, minWidth: 4 }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center gap-1.5 tabular-nums">
            <span className={`h-2 w-2 rounded-full ${segment.color}`} aria-hidden />
            {segment.label} ({statusCounts[segment.key].toLocaleString("es-MX")})
          </li>
        ))}
      </ul>
    </div>
  );
}
