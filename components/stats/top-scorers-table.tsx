import Link from "next/link";
import { Eyebrow } from "@/components/ui/eyebrow";
import { TextLink } from "@/components/ui/text-link";
import { EmptyState } from "@/components/ui/empty-state";
import { FallbackImage } from "@/components/ui/fallback-image";
import { PublicRankTable, type PublicRankColumn } from "@/components/stats/public-rank-table";
import { StatsAvatar } from "@/components/stats/stats-avatar";
import type { TopScorerItem } from "@/lib/stats/get-season-stats";

interface TopScorersTableProps {
  scorers: TopScorerItem[];
  leagueSlug: string;
  basePath?: string;
  theme?: "light" | "dark";
}

const linkClass =
  "pub-focus rounded-sm underline-offset-4 transition-colors duration-150 hover:underline";

function PublicTopScorers({
  scorers,
  leagueSlug,
  basePath,
}: {
  scorers: TopScorerItem[];
  leagueSlug: string;
  basePath: string;
}) {
  const columns: PublicRankColumn<TopScorerItem>[] = [
    {
      id: "rank",
      header: "#",
      width: "w-10",
      cell: (_row, index) => <span className="text-pub-muted">{index + 1}</span>,
    },
    {
      id: "player",
      header: "Jugador",
      cell: (scorer) => (
        <span className="flex items-center gap-3">
          <StatsAvatar src={scorer.playerPhoto} name={scorer.playerName} />
          <span className="min-w-0">
            <Link
              href={`${basePath}/${leagueSlug}/players/${scorer.playerId}`}
              className={`${linkClass} block font-medium text-pub-ink`}
            >
              {scorer.playerName}
            </Link>
            <span className="block text-xs text-pub-muted sm:hidden">
              {scorer.teamName}
              {scorer.penaltyGoals > 0 ? ` · ${scorer.penaltyGoals} de penal` : ""}
            </span>
          </span>
        </span>
      ),
    },
    {
      id: "team",
      header: "Equipo",
      mobile: false,
      cell: (scorer) =>
        scorer.teamSlug ? (
          <Link href={`${basePath}/${leagueSlug}/teams/${scorer.teamSlug}`} className={linkClass}>
            {scorer.teamName}
          </Link>
        ) : (
          scorer.teamName
        ),
    },
    {
      id: "open-play",
      header: "Jugada",
      title: "Goles de jugada",
      align: "end",
      mobile: false,
      width: "w-24",
      cell: (scorer) => scorer.goals,
    },
    {
      id: "penalty",
      header: "Penal",
      title: "Goles de penal",
      align: "end",
      mobile: false,
      width: "w-24",
      cell: (scorer) => scorer.penaltyGoals,
    },
    {
      id: "total",
      header: "Goles",
      title: "Total de goles",
      align: "end",
      highlight: true,
      width: "w-20",
      cell: (scorer, index) => (
        <span className={index === 0 ? "text-pub-accent" : undefined}>{scorer.totalGoals}</span>
      ),
    },
  ];

  return (
    <PublicRankTable
      caption="Goleo individual"
      rows={scorers}
      getKey={(scorer) => scorer.playerId}
      columns={columns}
    />
  );
}

export function TopScorersTable({
  scorers,
  leagueSlug,
  basePath = "/liga",
  theme,
}: TopScorersTableProps) {
  const isDark = theme === "dark" || (theme === undefined && basePath.startsWith("/liga"));

  if (scorers.length === 0) {
    return (
      <EmptyState
        tone={isDark ? "inverse" : "default"}
        className={isDark ? "border-0 bg-transparent p-0 sm:p-0" : undefined}
        title="Goleo individual no disponible"
        description="Aún no se cuenta con el registro de anotadores por partido para esta temporada."
      />
    );
  }

  if (isDark) {
    return <PublicTopScorers scorers={scorers} leagueSlug={leagueSlug} basePath={basePath} />;
  }

  return (
    <div className="space-y-3">
      {/* Vista Mobile Cards */}
      <div className="space-y-2 md:hidden">
        {scorers.map((scorer, index) => (
          <div
            key={scorer.playerId}
            className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-3 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium tabular-nums ${
                index === 0
                  ? "bg-amber-100 text-amber-800"
                  : index === 1
                  ? "bg-slate-100 text-slate-700"
                  : index === 2
                  ? "bg-orange-100 text-orange-800"
                  : "bg-gray-50 text-gray-600"
              }`}>
                {index + 1}
              </span>
              <div className="relative h-9 w-9 overflow-hidden rounded-full border shrink-0 bg-gray-100 border-gray-200">
                <FallbackImage
                  src={scorer.playerPhoto}
                  alt={scorer.playerName}
                  width={36}
                  height={36}
                  className="h-full w-full object-cover"
                  fallback={
                    <div className="flex h-full w-full items-center justify-center text-xs font-medium text-gray-600">
                      {scorer.playerName.charAt(0).toUpperCase()}
                    </div>
                  }
                />
              </div>
              <div className="min-w-0">
                <TextLink
                  href={`${basePath}/${leagueSlug}/players/${scorer.playerId}`}
                  className="truncate font-medium block text-gray-900"
                >
                  {scorer.playerName}
                </TextLink>
                <div className="flex items-center gap-1 truncate text-xs text-gray-500">
                  {scorer.teamSlug ? (
                    <TextLink
                      href={`${basePath}/${leagueSlug}/teams/${scorer.teamSlug}`}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      {scorer.teamName}
                    </TextLink>
                  ) : (
                    <span>{scorer.teamName}</span>
                  )}
                  {scorer.penaltyGoals > 0 && (
                    <span className="tabular-nums text-gray-600">({scorer.penaltyGoals} de penal)</span>
                  )}
                </div>
              </div>
            </div>
            <div className="text-right pl-2">
              <span className="font-display text-2xl font-semibold tabular-nums text-gray-900">
                {scorer.totalGoals}
              </span>
              <span className="block text-xs font-medium text-gray-600">
                Goles
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Vista Desktop Table */}
      <div className="hidden overflow-x-auto rounded-xl border md:block border-gray-200">
        <table className="min-w-full divide-y text-sm divide-gray-200 bg-white">
          <thead className="bg-gray-50 text-gray-600">
            <tr className="text-left">
              <th scope="col" className="px-4 py-3 w-12 text-center">
                <Eyebrow as="span">#</Eyebrow>
              </th>
              <th scope="col" className="px-4 py-3">
                <Eyebrow as="span">Jugador</Eyebrow>
              </th>
              <th scope="col" className="px-4 py-3">
                <Eyebrow as="span">Equipo</Eyebrow>
              </th>
              <th scope="col" className="px-4 py-3 text-center" title="Goles de jugada">
                <Eyebrow as="span">Jugada</Eyebrow>
              </th>
              <th scope="col" className="px-4 py-3 text-center" title="Goles de penal">
                <Eyebrow as="span">Penal</Eyebrow>
              </th>
              <th scope="col" className="px-4 py-3 text-center" title="Total de goles">
                <Eyebrow as="span" className="text-gray-900">Total de goles</Eyebrow>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700">
            {scorers.map((scorer, index) => (
              <tr key={scorer.playerId} className="transition-colors duration-150 hover:bg-gray-50">
                <td className="px-4 py-3 text-center font-medium">
                  <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium tabular-nums ${
                    index === 0
                      ? "bg-amber-100 text-amber-800"
                      : index === 1
                      ? "bg-slate-100 text-slate-700"
                      : index === 2
                      ? "bg-orange-100 text-orange-800"
                      : "text-gray-500"
                  }`}>
                    {index + 1}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">
                  <div className="flex items-center gap-3">
                    <div className="relative h-8 w-8 overflow-hidden rounded-full border shrink-0 bg-gray-100 border-gray-200">
                      <FallbackImage
                        src={scorer.playerPhoto}
                        alt={scorer.playerName}
                        width={32}
                        height={32}
                        className="h-full w-full object-cover"
                        fallback={
                          <div className="flex h-full w-full items-center justify-center text-xs font-medium text-gray-600">
                            {scorer.playerName.charAt(0).toUpperCase()}
                          </div>
                        }
                      />
                    </div>
                    <TextLink href={`${basePath}/${leagueSlug}/players/${scorer.playerId}`}>
                      {scorer.playerName}
                    </TextLink>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {scorer.teamSlug ? (
                    <TextLink href={`${basePath}/${leagueSlug}/teams/${scorer.teamSlug}`}>
                      {scorer.teamName}
                    </TextLink>
                  ) : (
                    scorer.teamName
                  )}
                </td>
                <td className="px-4 py-3 text-center tabular-nums text-gray-600">{scorer.goals}</td>
                <td className="px-4 py-3 text-center tabular-nums text-gray-600">{scorer.penaltyGoals}</td>
                <td className="px-4 py-3 text-center font-display text-base font-semibold tabular-nums text-gray-900">
                  {scorer.totalGoals}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
