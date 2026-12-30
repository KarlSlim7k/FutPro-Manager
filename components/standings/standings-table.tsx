import { Eyebrow } from "@/components/ui/eyebrow";
import { TextLink } from "@/components/ui/text-link";
import { StandingMobileList } from "@/components/standings/standing-mobile-card";
import type { Standing } from "@/types/database";

type StandingsTableProps = {
  standings: Standing[];
  teamMap: Map<string, { name: string; slug: string }>;
  leagueSlug: string;
};

export function StandingsTable({ standings, teamMap, leagueSlug }: StandingsTableProps) {
  const sorted = [...standings].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goal_difference !== a.goal_difference) return b.goal_difference - a.goal_difference;
    const aGf = a.goals_for ?? -1;
    const bGf = b.goals_for ?? -1;
    if (bGf !== aGf) return bGf - aGf;
    const aName = teamMap.get(a.team_id)?.name ?? "";
    const bName = teamMap.get(b.team_id)?.name ?? "";
    return aName.localeCompare(bName);
  });

  return (
    <>
      {/* Vista compacta móvil (< md) */}
      <StandingMobileList
        leagueSlug={leagueSlug}
        rows={sorted.map((row) => {
          const team = teamMap.get(row.team_id);
          return {
            ...row,
            team: team ? { id: row.team_id, name: team.name, slug: team.slug } : null,
          };
        })}
      />

      {/* Desktop table layout (md+) */}
      <div className="hidden overflow-x-auto rounded-xl border border-gray-200 md:block">
        <table className="min-w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-500">
              <th className="px-3 py-3">
                <Eyebrow as="span">Pos</Eyebrow>
              </th>
              <th className="px-3 py-3">
                <Eyebrow as="span">Equipo</Eyebrow>
              </th>
              <th className="px-3 py-3 text-center">
                <Eyebrow as="span">PJ</Eyebrow>
              </th>
              <th className="px-3 py-3 text-center">
                <Eyebrow as="span">G</Eyebrow>
              </th>
              <th className="px-3 py-3 text-center">
                <Eyebrow as="span">E</Eyebrow>
              </th>
              <th className="px-3 py-3 text-center">
                <Eyebrow as="span">P</Eyebrow>
              </th>
              <th className="px-3 py-3 text-center">
                <Eyebrow as="span">GF</Eyebrow>
              </th>
              <th className="px-3 py-3 text-center">
                <Eyebrow as="span">GC</Eyebrow>
              </th>
              <th className="px-3 py-3 text-center">
                <Eyebrow as="span">DG</Eyebrow>
              </th>
              <th className="px-3 py-3 text-center">
                <Eyebrow as="span" className="text-gray-900">Pts</Eyebrow>
              </th>
            </tr>
          </thead>
        <tbody className="divide-y divide-gray-100">
          {sorted.map((row, index) => {
            const team = teamMap.get(row.team_id);
            return (
              <tr
                key={row.team_id}
                className="transition-colors duration-150 hover:bg-gray-50"
              >
                <td className="px-3 py-3 text-gray-600">{index + 1}</td>
                <td className="px-3 py-3 font-medium text-gray-900">
                  {team ? (
                    <TextLink
                      href={`/dashboard/leagues/${leagueSlug}/teams/${team.slug}`}
                    >
                      {team.name}
                    </TextLink>
                  ) : (
                    "Equipo desconocido"
                  )}
                </td>
                <td className="px-3 py-3 text-center text-gray-600">{row.played}</td>
                <td className="px-3 py-3 text-center text-gray-600">{row.won ?? "—"}</td>
                <td className="px-3 py-3 text-center text-gray-600">{row.drawn ?? "—"}</td>
                <td className="px-3 py-3 text-center text-gray-600">{row.lost ?? "—"}</td>
                <td className="px-3 py-3 text-center text-gray-600">{row.goals_for ?? "—"}</td>
                <td className="px-3 py-3 text-center text-gray-600">{row.goals_against ?? "—"}</td>
                <td className="px-3 py-3 text-center text-gray-600">{row.goal_difference}</td>
                <td className="px-3 py-3 text-center font-display font-semibold text-gray-900">{row.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    </>
  );
}
