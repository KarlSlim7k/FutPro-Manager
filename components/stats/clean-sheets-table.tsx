import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { PublicRankTable, type PublicRankColumn } from "@/components/stats/public-rank-table";
import { StatsAvatar } from "@/components/stats/stats-avatar";
import type { CleanSheetItem } from "@/lib/stats/get-season-stats";

interface CleanSheetsTableProps {
  cleanSheets: CleanSheetItem[];
  leagueSlug: string;
  basePath?: string;
}

const linkClass =
  "pub-focus rounded-sm underline-offset-4 transition-colors duration-150 hover:underline";

/** Vallas invictas: solo existe en las pantallas públicas (tema oscuro). */
export function CleanSheetsTable({
  cleanSheets,
  leagueSlug,
  basePath = "/liga",
}: CleanSheetsTableProps) {
  if (cleanSheets.length === 0) {
    return (
      <EmptyState
        tone="inverse"
        className="border-0 bg-transparent p-0 sm:p-0"
        title="Sin partidos finalizados"
        description="Aún no hay partidos terminados en esta temporada para calcular las vallas invictas."
      />
    );
  }

  const columns: PublicRankColumn<CleanSheetItem>[] = [
    {
      id: "rank",
      header: "#",
      width: "w-10",
      cell: (_row, index) => <span className="text-pub-muted">{index + 1}</span>,
    },
    {
      id: "team",
      header: "Equipo",
      cell: (item) => (
        <span className="flex items-center gap-3">
          <StatsAvatar src={item.teamLogo} name={item.teamName} fit="contain" />
          <span className="min-w-0">
            {item.teamSlug ? (
              <Link
                href={`${basePath}/${leagueSlug}/teams/${item.teamSlug}`}
                className={`${linkClass} block font-medium text-pub-ink`}
              >
                {item.teamName}
              </Link>
            ) : (
              <span className="block font-medium text-pub-ink">{item.teamName}</span>
            )}
            <span className="block text-xs text-pub-muted sm:hidden">
              {item.cleanSheets} de {item.matchesPlayed} PJ ({item.cleanSheetPercentage}%)
            </span>
          </span>
        </span>
      ),
    },
    {
      id: "played",
      header: "PJ",
      title: "Partidos jugados",
      align: "end",
      mobile: false,
      width: "w-16",
      cell: (item) => item.matchesPlayed,
    },
    {
      id: "effectiveness",
      header: "Efectividad",
      title: "Efectividad en vallas invictas",
      align: "end",
      mobile: false,
      width: "w-28",
      cell: (item) => `${item.cleanSheetPercentage}%`,
    },
    {
      id: "clean-sheets",
      header: "A cero",
      title: "Partidos con portería imbatida",
      align: "end",
      highlight: true,
      width: "w-24",
      cell: (item, index) => (
        <span className={index === 0 ? "text-pub-accent" : undefined}>{item.cleanSheets}</span>
      ),
    },
  ];

  return (
    <PublicRankTable
      caption="Vallas invictas por equipo"
      rows={cleanSheets}
      getKey={(item) => item.teamId}
      columns={columns}
    />
  );
}
