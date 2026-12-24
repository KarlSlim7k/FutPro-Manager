import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";
import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { formatInstant } from "@/lib/dates/format-panel-date";
import type { MatchStatus } from "@/types/database";

export interface AssignedMatchItem {
  id: string;
  leagueName: string;
  leagueSlug: string;
  homeTeamName: string;
  awayTeamName: string;
  scheduledAt: string;
  status: MatchStatus;
  roundName: string | null;
}

const LINK_CLASS = "min-h-11 sm:min-h-0";

export function AssignedMatchesCard({
  matches,
  failed,
  className,
}: {
  matches: AssignedMatchItem[];
  failed: boolean;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <div>
          <CardTitle>Mis partidos asignados</CardTitle>
          <p className="mt-1 text-xs text-gray-600">Partidos donde eres árbitro.</p>
        </div>
        <TextLink href="/dashboard/matches" className={LINK_CLASS}>
          Ver partidos
        </TextLink>
      </CardHeader>
      <CardContent>
        {failed ? (
          <p className="text-sm text-gray-700">
            No se pudieron cargar tus partidos asignados. Recarga la página para intentarlo de nuevo.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {matches.map((match) => {
              const base = `/dashboard/leagues/${match.leagueSlug}/matches/${match.id}`;
              return (
                <li
                  key={match.id}
                  className="flex flex-col justify-between rounded-lg border border-gray-200 bg-white p-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                        Árbitro asignado
                      </span>
                      <MatchStatusBadge status={match.status} />
                    </div>
                    <span className="mt-2 block font-medium text-gray-900">
                      {match.homeTeamName} vs {match.awayTeamName}
                    </span>
                    <span className="mt-1 block text-xs text-gray-600">
                      {match.leagueName} · {match.roundName || "Jornada no definida"}
                    </span>
                    <span className="mt-1 block text-xs tabular-nums text-gray-600">
                      {formatInstant(match.scheduledAt, { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 border-t border-gray-100 pt-2 text-sm">
                    <TextLink href={base} className={LINK_CLASS}>
                      Detalle
                    </TextLink>
                    {match.status !== "cancelled" ? (
                      <TextLink href={`${base}/result`} className={LINK_CLASS}>
                        Resultado
                      </TextLink>
                    ) : null}
                    {match.status !== "cancelled" ? (
                      <TextLink href={`${base}/events`} className={LINK_CLASS}>
                        Eventos
                      </TextLink>
                    ) : null}
                    <TextLink href={`${base}/cedula`} className={LINK_CLASS}>
                      Cédula
                    </TextLink>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
