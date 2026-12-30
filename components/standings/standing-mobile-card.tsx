import { ChevronDown } from "lucide-react";
import { TextLink } from "@/components/ui/text-link";
import { cn } from "@/lib/utils";

import type { StandingRowViewModel } from "@/components/standings/types";

const FORM_META = {
  W: { letter: "V", label: "Victoria", className: "bg-emerald-700" },
  D: { letter: "E", label: "Empate", className: "bg-amber-700" },
  L: { letter: "D", label: "Derrota", className: "bg-red-700" },
} as const;

/** Racha de los últimos partidos en el dashboard (tema claro). */
export function StandingFormChips({ form }: { form: NonNullable<StandingRowViewModel["form"]> }) {
  return (
    <span className="inline-flex items-center gap-1">
      {form.map((result, index) => {
        const meta = FORM_META[result];
        return (
          <span
            key={index}
            title={meta.label}
            className={cn(
              "inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium text-white",
              meta.className
            )}
          >
            <span aria-hidden>{meta.letter}</span>
            <span className="sr-only">{meta.label}</span>
          </span>
        );
      })}
    </span>
  );
}

const DETAIL_STATS: {
  key: "won" | "drawn" | "lost" | "goals_for" | "goals_against";
  short: string;
  title: string;
}[] = [
  { key: "won", short: "G", title: "Ganados" },
  { key: "drawn", short: "E", title: "Empatados" },
  { key: "lost", short: "P", title: "Perdidos" },
  { key: "goals_for", short: "GF", title: "Goles a favor" },
  { key: "goals_against", short: "GC", title: "Goles en contra" },
];

const MOBILE_GRID =
  "grid grid-cols-[24px_minmax(0,1fr)_28px_32px_32px_16px] items-center gap-x-2";

interface StandingMobileListProps {
  rows: StandingRowViewModel[];
  leagueSlug: string;
  basePath?: string;
  enableTeamLinks?: boolean;
}

/**
 * Tabla compacta del dashboard en móvil (< md): posición, equipo, PJ, DG y Pts;
 * el resto se despliega con <details>. Las pantallas públicas usan
 * `PublicStandingsTable`.
 */
export function StandingMobileList({
  rows,
  leagueSlug,
  basePath = "/dashboard/leagues",
  enableTeamLinks = true,
}: StandingMobileListProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white md:hidden">
      <div
        aria-hidden
        className={cn(MOBILE_GRID, "h-10 bg-gray-50 px-3 text-xs font-medium text-gray-600")}
      >
        <span>#</span>
        <span>Equipo</span>
        <span className="text-right">PJ</span>
        <span className="text-right">DG</span>
        <span className="text-right">Pts</span>
        <span />
      </div>
      <ol>
        {rows.map((row, index) => {
          const name = row.team?.name ?? "Equipo desconocido";
          const teamSlug = row.team?.slug ?? null;
          const logoUrl = row.team?.logo_url ?? null;

          return (
            <li key={`${row.team_id}-${index}`} className="border-t border-gray-100">
              <details className="group">
                <summary
                  aria-label={`Posición ${index + 1}, ${name}, ${row.played} partidos jugados, diferencia de goles ${row.goal_difference}, ${row.points} puntos`}
                  className={cn(
                    MOBILE_GRID,
                    "min-h-11 cursor-pointer list-none px-3 py-2 tabular-nums transition-colors duration-150 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-700 [&::-webkit-details-marker]:hidden"
                  )}
                >
                  <span className="text-sm text-gray-600">{index + 1}</span>
                  <span className="flex min-w-0 items-center gap-2">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- logo_url admite cualquier host; next/image exigiría remotePatterns.
                      <img
                        src={logoUrl}
                        alt=""
                        width={24}
                        height={24}
                        loading="lazy"
                        decoding="async"
                        className="h-6 w-6 shrink-0 rounded object-contain"
                      />
                    ) : null}
                    <span className="line-clamp-2 break-words text-sm font-medium text-gray-900">
                      {name}
                    </span>
                  </span>
                  <span className="text-right text-sm text-gray-600">{row.played}</span>
                  <span className="text-right text-sm text-gray-600">{row.goal_difference}</span>
                  <span className="text-right font-display text-base font-semibold text-gray-900">
                    {row.points}
                  </span>
                  <ChevronDown className="h-4 w-4 text-gray-500 group-open:rotate-180" aria-hidden />
                </summary>

                <div className="px-3 pb-3 pt-1">
                  <dl className="grid grid-cols-5 gap-2 rounded-lg bg-gray-50 py-2 text-center tabular-nums">
                    {DETAIL_STATS.map((stat) => (
                      <div key={stat.key}>
                        <dt className="text-xs font-medium text-gray-600">
                          <abbr title={stat.title} className="no-underline">
                            {stat.short}
                          </abbr>
                        </dt>
                        <dd className="text-sm text-gray-900">{row[stat.key] ?? "—"}</dd>
                      </div>
                    ))}
                  </dl>
                  {(row.form && row.form.length > 0) || (teamSlug && enableTeamLinks) ? (
                    <div className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-3">
                      {row.form && row.form.length > 0 ? (
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                          <span>Racha</span>
                          <StandingFormChips form={row.form} />
                        </div>
                      ) : (
                        <span />
                      )}
                      {teamSlug && enableTeamLinks ? (
                        <TextLink
                          href={`${basePath}/${leagueSlug}/teams/${teamSlug}`}
                          className="min-h-11"
                        >
                          Ver equipo
                        </TextLink>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </details>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
