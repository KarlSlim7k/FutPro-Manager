import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { PublicButton } from "@/components/public/public-button";
import { PublicRankTable, type PublicRankColumn } from "@/components/stats/public-rank-table";
import { cn } from "@/lib/utils";

import type { StandingRowViewModel } from "@/components/standings/types";

interface PublicStandingsTableProps {
  rows: StandingRowViewModel[];
  leagueSlug: string;
  basePath?: string;
  enableTeamLinks?: boolean;
}

/** Diferencia de goles con signo: +12, −3 y 0. */
export function formatGoalDifference(value: number): string {
  if (value > 0) return `+${value}`;
  if (value < 0) return `\u2212${Math.abs(value)}`;
  return "0";
}

function renderOptionalStat(value: number | null) {
  if (value === null) {
    return (
      <span className="text-pub-muted" title="No disponible" aria-label="No disponible">
        —
      </span>
    );
  }
  return value;
}

const FORM_META = {
  W: { letter: "V", label: "Victoria", className: "text-pub-ink" },
  D: { letter: "E", label: "Empate", className: "text-pub-soft" },
  L: { letter: "D", label: "Derrota", className: "text-pub-bad" },
} as const;

function FormChips({ form }: { form: NonNullable<StandingRowViewModel["form"]> }) {
  return (
    <span className="inline-flex items-center gap-1">
      {form.map((result, index) => {
        const meta = FORM_META[result];
        return (
          <span
            key={index}
            title={meta.label}
            className={cn(
              "inline-flex h-6 w-6 items-center justify-center rounded-md bg-pub-raised text-xs font-medium",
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

function TeamLogo({ url, hasAnyLogo }: { url: string | null; hasAnyLogo: boolean }) {
  if (!hasAnyLogo) return null;
  if (!url) return <span className="h-6 w-6 shrink-0 rounded-full bg-pub-raised" aria-hidden />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- logo_url admite cualquier host; next/image exigiría remotePatterns.
    <img
      src={url}
      alt=""
      width={24}
      height={24}
      loading="lazy"
      decoding="async"
      className="h-6 w-6 shrink-0 rounded-full object-contain"
    />
  );
}

const DETAIL_STATS: { key: "won" | "drawn" | "lost" | "goals_for" | "goals_against"; short: string; title: string }[] = [
  { key: "won", short: "G", title: "Ganados" },
  { key: "drawn", short: "E", title: "Empatados" },
  { key: "lost", short: "P", title: "Perdidos" },
  { key: "goals_for", short: "GF", title: "Goles a favor" },
  { key: "goals_against", short: "GC", title: "Goles en contra" },
];

const MOBILE_GRID =
  "grid grid-cols-[24px_minmax(0,1fr)_28px_40px_36px_16px] items-center gap-x-2";

export function PublicStandingsTable({
  rows,
  leagueSlug,
  basePath = "/liga",
  enableTeamLinks = true,
}: PublicStandingsTableProps) {
  const hasAnyLogo = rows.some((row) => Boolean(row.team?.logo_url));
  const hasMissingBreakdown = rows.some(
    (row) =>
      row.won === null ||
      row.drawn === null ||
      row.lost === null ||
      row.goals_for === null ||
      row.goals_against === null
  );

  const teamHref = (row: StandingRowViewModel) =>
    row.team?.slug && enableTeamLinks ? `${basePath}/${leagueSlug}/teams/${row.team.slug}` : null;

  const columns: PublicRankColumn<StandingRowViewModel>[] = [
    {
      id: "position",
      header: "#",
      width: "w-12",
      cell: (_row, index) => (
        <span className={index === 0 ? "font-medium text-pub-accent" : "text-pub-muted"}>
          {index + 1}
        </span>
      ),
    },
    {
      id: "team",
      header: "Equipo",
      cell: (row) => {
        const name = row.team?.name ?? "Equipo desconocido";
        const href = teamHref(row);
        return (
          <span className="flex items-center gap-3">
            <TeamLogo url={row.team?.logo_url ?? null} hasAnyLogo={hasAnyLogo} />
            {href ? (
              <Link
                href={href}
                className="pub-focus rounded-sm font-medium text-pub-ink underline-offset-4 transition-colors duration-150 hover:underline"
              >
                {name}
              </Link>
            ) : (
              <span className="font-medium text-pub-ink">{name}</span>
            )}
          </span>
        );
      },
    },
    { id: "played", header: "PJ", title: "Partidos jugados", align: "end", width: "w-14", cell: (row) => row.played },
    { id: "won", header: "G", title: "Ganados", align: "end", width: "w-12", cell: (row) => renderOptionalStat(row.won) },
    { id: "drawn", header: "E", title: "Empatados", align: "end", width: "w-12", cell: (row) => renderOptionalStat(row.drawn) },
    { id: "lost", header: "P", title: "Perdidos", align: "end", width: "w-12", cell: (row) => renderOptionalStat(row.lost) },
    { id: "gf", header: "GF", title: "Goles a favor", align: "end", width: "w-14", cell: (row) => renderOptionalStat(row.goals_for) },
    { id: "gc", header: "GC", title: "Goles en contra", align: "end", width: "w-14", cell: (row) => renderOptionalStat(row.goals_against) },
    {
      id: "gd",
      header: "DG",
      title: "Diferencia de goles",
      align: "end",
      width: "w-16",
      cell: (row) => formatGoalDifference(row.goal_difference),
    },
    {
      id: "points",
      header: "Pts",
      title: "Puntos",
      align: "end",
      width: "w-20",
      highlight: true,
      cell: (row, index) => (
        <span className={index === 0 ? "text-pub-accent" : undefined}>{row.points}</span>
      ),
    },
    {
      id: "form",
      header: "Racha",
      title: "Resultados de los últimos partidos (V victoria, E empate, D derrota)",
      width: "w-40",
      cell: (row) =>
        row.form && row.form.length > 0 ? (
          <FormChips form={row.form} />
        ) : (
          <span className="text-pub-muted" aria-label="Sin partidos recientes">
            -
          </span>
        ),
    },
  ];

  return (
    <>
      <PublicRankTable
        caption="Clasificación general"
        rows={rows}
        getKey={(row, index) => `${row.team_id}-${index}`}
        columns={columns}
        className="hidden md:block"
      />

      {/* Móvil: tabla compacta (#, equipo, PJ, DG, Pts); el resto abre con <details>. */}
      <div className="-mx-3 md:hidden">
        <div
          aria-hidden
          className={cn(MOBILE_GRID, "h-10 border-b border-pub-line px-3 text-xs font-medium text-pub-muted")}
        >
          <span>#</span>
          <span>Equipo</span>
          <span className="text-right">PJ</span>
          <span className="text-right">DG</span>
          <span className="text-right text-pub-ink">Pts</span>
          <span />
        </div>
        <ol>
          {rows.map((row, index) => {
            const name = row.team?.name ?? "Equipo desconocido";
            const href = teamHref(row);
            const goalDifference = formatGoalDifference(row.goal_difference);
            const isLeader = index === 0;

            return (
              <li
                key={`${row.team_id}-${index}`}
                className="border-t border-pub-line first:border-t-0"
              >
                <details className="group">
                  <summary
                    aria-label={`Posición ${index + 1}, ${name}, ${row.played} partidos jugados, diferencia de goles ${goalDifference}, ${row.points} puntos`}
                    className={cn(
                      MOBILE_GRID,
                      "pub-focus min-h-11 cursor-pointer list-none px-3 py-1 tabular-nums transition-colors duration-150 hover:bg-pub-line [&::-webkit-details-marker]:hidden"
                    )}
                  >
                    <span className={cn("text-sm", isLeader ? "font-medium text-pub-accent" : "text-pub-muted")}>
                      {index + 1}
                    </span>
                    <span className="flex min-w-0 items-center gap-2">
                      <TeamLogo url={row.team?.logo_url ?? null} hasAnyLogo={hasAnyLogo} />
                      <span className="line-clamp-2 text-sm font-medium text-pub-ink">{name}</span>
                    </span>
                    <span className="text-right text-sm text-pub-soft">{row.played}</span>
                    <span className="text-right text-sm text-pub-soft">{goalDifference}</span>
                    <span
                      className={cn(
                        "text-right font-display text-base font-semibold",
                        isLeader ? "text-pub-accent" : "text-pub-ink"
                      )}
                    >
                      {row.points}
                    </span>
                    <ChevronDown
                      className="h-4 w-4 text-pub-muted group-open:rotate-180"
                      strokeWidth={1.5}
                      aria-hidden
                    />
                  </summary>

                  <div className="px-3 pb-3 pt-1">
                    <dl className="grid grid-cols-5 gap-2 rounded-lg bg-pub-raised/60 py-2 text-center tabular-nums">
                      {DETAIL_STATS.map((stat) => (
                        <div key={stat.key}>
                          <dt className="text-xs text-pub-muted">
                            <abbr title={stat.title} className="no-underline">
                              {stat.short}
                            </abbr>
                          </dt>
                          <dd className="text-sm text-pub-ink">{renderOptionalStat(row[stat.key])}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
                      {row.form && row.form.length > 0 ? (
                        <div className="flex items-center gap-2 text-xs text-pub-muted">
                          <span>Racha</span>
                          <FormChips form={row.form} />
                        </div>
                      ) : (
                        <span />
                      )}
                      {href ? (
                        <PublicButton href={href} variant="ghost" size="sm">
                          Ver equipo
                        </PublicButton>
                      ) : null}
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </div>
      {hasMissingBreakdown ? (
        <p className="mt-3 text-xs text-pub-muted">
          Nota: los campos marcados con — (G, E, P, GF, GC) no están disponibles en la tabla oficial publicada por la liga.
        </p>
      ) : null}
    </>
  );
}
