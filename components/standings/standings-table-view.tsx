import { Eyebrow } from "@/components/ui/eyebrow";
import { TextLink } from "@/components/ui/text-link";
import { PublicStandingsTable } from "@/components/standings/public-standings-table";
import {
  StandingFormChips,
  StandingMobileList,
} from "@/components/standings/standing-mobile-card";

import type { StandingRowViewModel } from "@/components/standings/types";

interface StandingsTableViewProps {
  rows: StandingRowViewModel[];
  leagueSlug: string;
  basePath?: string;
  enableTeamLinks?: boolean;
  /** `dark`: pantallas públicas (tabla propia); sin valor se deduce de `basePath`. */
  theme?: "light" | "dark";
}

export function StandingsTableView({
  rows,
  leagueSlug,
  basePath = "/dashboard/leagues",
  enableTeamLinks = true,
  theme,
}: StandingsTableViewProps) {
  const isDark = theme === "dark" || (theme === undefined && basePath.startsWith("/liga"));
  const hasMissingBreakdown = rows.some(
    (row) =>
      row.won === null ||
      row.drawn === null ||
      row.lost === null ||
      row.goals_for === null ||
      row.goals_against === null
  );

  if (isDark) {
    return (
      <PublicStandingsTable
        rows={rows}
        leagueSlug={leagueSlug}
        basePath={basePath}
        enableTeamLinks={enableTeamLinks}
      />
    );
  }

  return (
    <>
      {/* Vista compacta móvil (< md) */}
      <StandingMobileList
        rows={rows}
        leagueSlug={leagueSlug}
        basePath={basePath}
        enableTeamLinks={enableTeamLinks}
      />

      {/* Vista Desktop / Tablet (md+) */}
      <div className="hidden overflow-x-auto rounded-xl border border-gray-200 md:block">
      <table className="min-w-full divide-y divide-gray-200 bg-white text-sm tabular-nums">
        <thead className="bg-gray-50 text-gray-600">
          <tr className="text-left">
            <th scope="col" className="px-4 py-3">
              <Eyebrow as="span">#</Eyebrow>
            </th>
            <th scope="col" className="px-4 py-3">
              <Eyebrow as="span">Equipo</Eyebrow>
            </th>
            <th scope="col" className="px-4 py-3 text-center" title="Partidos jugados">
              <Eyebrow as="span">PJ</Eyebrow>
            </th>
            <th scope="col" className="px-4 py-3 text-center" title="Ganados">
              <Eyebrow as="span">G</Eyebrow>
            </th>
            <th scope="col" className="px-4 py-3 text-center" title="Empatados">
              <Eyebrow as="span">E</Eyebrow>
            </th>
            <th scope="col" className="px-4 py-3 text-center" title="Perdidos">
              <Eyebrow as="span">P</Eyebrow>
            </th>
            <th scope="col" className="px-4 py-3 text-center" title="Goles a favor">
              <Eyebrow as="span">GF</Eyebrow>
            </th>
            <th scope="col" className="px-4 py-3 text-center" title="Goles en contra">
              <Eyebrow as="span">GC</Eyebrow>
            </th>
            <th scope="col" className="px-4 py-3 text-center" title="Diferencia de goles">
              <Eyebrow as="span">DG</Eyebrow>
            </th>
            <th scope="col" className="px-4 py-3 text-center" title="Puntos">
              <Eyebrow as="span" className="text-gray-900">Pts</Eyebrow>
            </th>
            <th scope="col" className="px-4 py-3 text-center" title="Forma en los últimos partidos (V=Victoria, E=Empate, D=Derrota)">
              <Eyebrow as="span">Forma</Eyebrow>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 text-gray-700">
          {rows.map((row, index) => {
            const teamName = row.team?.name ?? "Equipo desconocido";
            const teamSlug = row.team?.slug ?? null;
            const logoUrl = row.team?.logo_url ?? null;

            return (
              <tr key={`${row.team_id}-${index}`} className="transition-colors duration-150 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-emerald-800">{index + 1}</td>
                <td className="px-4 py-3 font-medium text-gray-900">
                  <div className="flex items-center gap-2.5">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- logo_url admite cualquier host; next/image exigiría remotePatterns.
                      <img
                        src={logoUrl}
                        alt=""
                        width={24}
                        height={24}
                        loading="lazy"
                        decoding="async"
                        className="h-6 w-6 rounded border object-contain shrink-0 border-gray-200"
                      />
                    ) : null}
                    {teamSlug && enableTeamLinks ? (
                      <TextLink href={`${basePath}/${leagueSlug}/teams/${teamSlug}`}>
                        {teamName}
                      </TextLink>
                    ) : (
                      <span>{teamName}</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-center">{row.played}</td>
                <td className="px-4 py-3 text-center">{row.won ?? "—"}</td>
                <td className="px-4 py-3 text-center">{row.drawn ?? "—"}</td>
                <td className="px-4 py-3 text-center">{row.lost ?? "—"}</td>
                <td className="px-4 py-3 text-center">{row.goals_for ?? "—"}</td>
                <td className="px-4 py-3 text-center">{row.goals_against ?? "—"}</td>
                <td className="px-4 py-3 text-center">{row.goal_difference}</td>
                <td className="px-4 py-3 text-center font-display font-semibold text-gray-900">{row.points}</td>
                <td className="px-4 py-3 text-center">
                  {row.form && row.form.length > 0 ? (
                    <div className="flex justify-center">
                      <StandingFormChips form={row.form} />
                    </div>
                  ) : (
                    <span className="text-gray-500 text-xs">-</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    {hasMissingBreakdown ? (
      <p className="mt-3 text-xs text-gray-500">
        Nota: los campos marcados con — (G, E, P, GF, GC) no están disponibles en la tabla oficial publicada por la liga.
      </p>
    ) : null}
    </>
  );
}
