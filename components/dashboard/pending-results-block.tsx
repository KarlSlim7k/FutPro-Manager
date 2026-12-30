import { ClipboardList } from "lucide-react";
import { Card } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";
import { LoadErrorNotice } from "@/components/dashboard/load-error-notice";
import { formatInstant } from "@/lib/dates/format-panel-date";
import { formatCount } from "@/lib/labels/plural";

export interface PendingResultMatch {
  id: string;
  homeTeamName: string;
  awayTeamName: string;
  leagueName: string;
  leagueSlug: string;
  roundName: string | null;
  scheduledAt: string | null;
}

const VISIBLE_ROWS = 5;

interface PendingResultsBlockProps {
  /** Filas cargadas, del partido más antiguo al más reciente. */
  matches: PendingResultMatch[];
  /** Total real, puede ser mayor que las filas. */
  total: number;
  failed?: boolean;
  namesFailed?: boolean;
}

function PendingRow({ match }: { match: PendingResultMatch }) {
  return (
    <li className="flex items-center justify-between gap-3 py-3 sm:gap-4">
      <div className="min-w-0">
        <p className="break-words text-sm font-medium text-gray-900">
          {match.homeTeamName} vs {match.awayTeamName}
        </p>
        {/* En móvil, la fecha va en su propia línea; en sm o más, todo en una. */}
        <p className="text-xs tabular-nums text-gray-600">
          <span className="block sm:inline">
            {match.leagueName} · {match.roundName || "Jornada no definida"}
          </span>
          <span className="hidden sm:inline"> · </span>
          <span className="block whitespace-nowrap sm:inline">
            {formatInstant(match.scheduledAt, { dateStyle: "medium", timeStyle: "short" })}
          </span>
        </p>
      </div>
      {match.leagueSlug ? (
        <TextLink
          href={`/dashboard/leagues/${match.leagueSlug}/matches/${match.id}/result`}
          aria-label={`Capturar resultado: ${match.homeTeamName} vs ${match.awayTeamName}`}
          className="min-h-11 shrink-0 justify-end sm:min-h-0"
        >
          <span className="sm:hidden">Capturar</span>
          <span className="hidden sm:inline">Capturar resultado</span>
        </TextLink>
      ) : null}
    </li>
  );
}

export function PendingResultsBlock({
  matches,
  total,
  failed = false,
  namesFailed = false,
}: PendingResultsBlockProps) {
  if (failed) {
    return <LoadErrorNotice title="No se pudieron cargar los partidos sin resultado" />;
  }
  if (total === 0) return null;

  const hidden = matches.slice(VISIBLE_ROWS);

  return (
    <Card>
      <div className="flex items-start gap-3">
        <ClipboardList className="mt-1 h-4 w-4 shrink-0 text-amber-700" aria-hidden />
        <div>
          <h2 className="text-base font-semibold text-gray-900">
            {formatCount(total, "partido sin resultado", "partidos sin resultado")}
          </h2>
          <p className="mt-0.5 text-sm text-gray-600">
            {total === 1
              ? "Ya pasó su fecha y sigue como programado"
              : "Ya pasó su fecha y siguen como programados"}
          </p>
        </div>
      </div>

      <ul className="mt-3 divide-y divide-gray-200 border-t border-gray-200">
        {matches.slice(0, VISIBLE_ROWS).map((match) => (
          <PendingRow key={match.id} match={match} />
        ))}
      </ul>

      {hidden.length > 0 ? (
        <details className="border-t border-gray-200">
          <summary className="min-h-11 cursor-pointer rounded-sm py-3 text-sm font-medium text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">
            Ver {formatCount(hidden.length, "partido más", "partidos más")}
          </summary>
          <ul className="divide-y divide-gray-200 border-t border-gray-200">
            {hidden.map((match) => (
              <PendingRow key={match.id} match={match} />
            ))}
          </ul>
          {total > matches.length ? (
            <p className="border-t border-gray-200 pt-3 text-xs tabular-nums text-gray-600">
              Se muestran {matches.length.toLocaleString("es-MX")} de {total.toLocaleString("es-MX")}
            </p>
          ) : null}
        </details>
      ) : null}

      {namesFailed ? (
        <p className="mt-2 text-xs text-gray-600">No se pudieron cargar algunos nombres de equipos.</p>
      ) : null}
    </Card>
  );
}
