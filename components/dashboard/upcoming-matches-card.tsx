import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatInstant } from "@/lib/dates/format-panel-date";

export interface UpcomingMatchItem {
  id: string;
  homeTeamName: string;
  awayTeamName: string;
  leagueName: string;
  scheduledAt: string;
}

export function UpcomingMatchesCard({
  matches,
  failed,
  namesFailed,
}: {
  matches: UpcomingMatchItem[];
  failed: boolean;
  namesFailed: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Próximos partidos</CardTitle>
      </CardHeader>
      <CardContent>
        {failed ? (
          <p className="text-sm text-gray-700">
            No se pudieron cargar los próximos partidos. Recarga la página para intentarlo de nuevo.
          </p>
        ) : matches.length === 0 ? (
          <p className="text-sm text-gray-600">No hay partidos programados próximamente.</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm">
            {matches.map((match) => (
              <li
                key={match.id}
                className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-2"
              >
                <span className="min-w-0 break-words text-gray-900">
                  {match.homeTeamName} vs {match.awayTeamName}
                  <span className="block text-xs text-gray-600">{match.leagueName}</span>
                </span>
                <span className="shrink-0 text-xs tabular-nums text-gray-600">
                  {formatInstant(match.scheduledAt, { dateStyle: "medium", timeStyle: "short" })}
                </span>
              </li>
            ))}
          </ul>
        )}
        {!failed && namesFailed ? (
          <p className="mt-3 text-xs text-gray-600">
            No se pudieron cargar algunos nombres de equipos o ligas.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
