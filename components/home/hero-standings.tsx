import { ArrowRight } from "lucide-react";
import { PublicButton } from "@/components/public/public-button";
import { cn } from "@/lib/utils";
import type { DemoMatch, DemoStandingRow } from "@/lib/home/get-home-data";
import { formatMatchDate } from "./format-match-date";

interface HeroStandingsProps {
  rows: DemoStandingRow[];
  isSample: boolean;
  lastResult?: DemoMatch;
  nextMatch?: DemoMatch;
  demoHref: string;
}

/**
 * La tabla de posiciones del hero: el momento principal de la portada.
 * Líder destacado, cifras tabulares y, debajo, el último resultado.
 */
export function HeroStandings({
  rows,
  isSample,
  lastResult,
  nextMatch,
  demoHref,
}: HeroStandingsProps) {
  const nextDate = nextMatch ? formatMatchDate(nextMatch.scheduledAt) : null;

  return (
    <section
      aria-labelledby="hero-standings-title"
      className="rounded-2xl border border-pub-line bg-pub-card"
    >
      <div className="flex items-baseline justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
        <h2
          id="hero-standings-title"
          className="font-display text-xl font-medium text-pub-ink"
        >
          Tabla de posiciones
        </h2>
        <span className="text-sm text-pub-muted">
          {isSample ? "Datos de ejemplo" : "Actualizado"}
        </span>
      </div>

      <div className="px-2 pb-2 pt-3 sm:px-3">
        <table className="w-full border-separate border-spacing-0 text-base tabular-nums">
          <thead>
            <tr className="text-sm text-pub-muted">
              <th scope="col" className="w-12 py-2 pl-3 text-left font-medium">
                <span className="sr-only">Posición</span>
                <span aria-hidden>#</span>
              </th>
              <th scope="col" className="py-2 text-left font-medium">
                Equipo
              </th>
              <th scope="col" className="w-12 py-2 text-right font-medium">
                <abbr title="Partidos jugados" className="no-underline">
                  PJ
                </abbr>
              </th>
              <th scope="col" className="w-14 py-2 text-right font-medium">
                <abbr title="Diferencia de goles" className="no-underline">
                  DG
                </abbr>
              </th>
              <th scope="col" className="w-16 py-2 pr-3 text-right font-medium">
                <abbr title="Puntos" className="no-underline">
                  Pts
                </abbr>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const leader = row.pos === 1;
              return (
                <tr
                  key={`${row.pos}-${row.name}`}
                  data-leader={leader ? "" : undefined}
                >
                  <td
                    className={cn(
                      "h-14 rounded-l-lg pl-3 font-display text-lg font-medium",
                      leader ? "bg-pub-raised text-pub-accent" : "text-pub-muted"
                    )}
                  >
                    {row.pos}
                  </td>
                  <td
                    className={cn(
                      "max-w-0 truncate pr-2",
                      leader
                        ? "bg-pub-raised font-semibold text-pub-ink"
                        : "font-medium text-pub-ink"
                    )}
                  >
                    {row.name}
                  </td>
                  <td
                    className={cn("text-right text-pub-soft", leader && "bg-pub-raised")}
                  >
                    {row.played}
                  </td>
                  <td
                    className={cn("text-right text-pub-soft", leader && "bg-pub-raised")}
                  >
                    {row.diff}
                  </td>
                  <td
                    className={cn(
                      "rounded-r-lg pr-3 text-right font-display text-xl",
                      leader
                        ? "bg-pub-raised font-semibold text-pub-accent"
                        : "font-medium text-pub-ink"
                    )}
                  >
                    {row.points}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {lastResult || nextMatch ? (
        <div className="space-y-3 border-t border-pub-line px-5 py-4 sm:px-6">
          {lastResult ? (
            <div>
              <p className="text-sm text-pub-muted">Último resultado</p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-3 text-base text-pub-ink">
                <span className="font-medium">{lastResult.home}</span>
                <span className="font-display text-xl font-semibold tabular-nums">
                  {lastResult.homeScore ?? 0}
                  <span className="px-1 text-pub-muted">–</span>
                  {lastResult.awayScore ?? 0}
                </span>
                <span className="font-medium">{lastResult.away}</span>
              </p>
            </div>
          ) : null}
          {nextMatch ? (
            <p className="truncate text-sm text-pub-soft">
              Próximo encuentro: {nextMatch.home} vs {nextMatch.away}
              {nextDate ? ` · ${nextDate}` : ""}
            </p>
          ) : null}
        </div>
      ) : null}

      {!isSample ? (
        <div className="border-t border-pub-line px-5 py-2 sm:px-6">
          <PublicButton href={demoHref} variant="ghost" size="sm" className="-ml-3">
            Ver tabla y calendario completo
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </PublicButton>
        </div>
      ) : null}
    </section>
  );
}
