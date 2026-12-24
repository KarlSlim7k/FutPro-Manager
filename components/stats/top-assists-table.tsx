import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { PublicRankTable, type PublicRankColumn } from "@/components/stats/public-rank-table";
import { StatsAvatar } from "@/components/stats/stats-avatar";
import type { TopAssistItem } from "@/lib/stats/get-season-stats";

interface TopAssistsTableProps {
  assists: TopAssistItem[];
  leagueSlug: string;
  basePath?: string;
}

const linkClass =
  "pub-focus rounded-sm underline-offset-4 transition-colors duration-150 hover:underline";

/** Máximos asistentes: solo existe en las pantallas públicas (tema oscuro). */
export function TopAssistsTable({
  assists,
  leagueSlug,
  basePath = "/liga",
}: TopAssistsTableProps) {
  if (assists.length === 0) {
    return (
      <EmptyState
        tone="inverse"
        className="border-0 bg-transparent p-0 sm:p-0"
        title="Sin asistencias registradas"
        description="Aún no se han registrado pases de gol o asistencias en los partidos de esta temporada."
      />
    );
  }

  const columns: PublicRankColumn<TopAssistItem>[] = [
    {
      id: "rank",
      header: "#",
      width: "w-10",
      cell: (_row, index) => <span className="text-pub-muted">{index + 1}</span>,
    },
    {
      id: "player",
      header: "Jugador",
      cell: (assist) => (
        <span className="flex items-center gap-3">
          <StatsAvatar src={assist.playerPhoto} name={assist.playerName} />
          <span className="min-w-0">
            <Link
              href={`${basePath}/${leagueSlug}/players/${assist.playerId}`}
              className={`${linkClass} block font-medium text-pub-ink`}
            >
              {assist.playerName}
            </Link>
            <span className="block text-xs text-pub-muted sm:hidden">{assist.teamName}</span>
          </span>
        </span>
      ),
    },
    {
      id: "team",
      header: "Equipo",
      mobile: false,
      cell: (assist) => (
        <span className="flex items-center gap-2">
          {assist.teamSlug ? (
            <Link href={`${basePath}/${leagueSlug}/teams/${assist.teamSlug}`} className={linkClass}>
              {assist.teamName}
            </Link>
          ) : (
            assist.teamName
          )}
        </span>
      ),
    },
    {
      id: "total",
      header: "Asistencias",
      title: "Pases de gol",
      align: "end",
      highlight: true,
      width: "w-28",
      cell: (assist, index) => (
        <span className={index === 0 ? "text-pub-accent" : undefined}>{assist.assists}</span>
      ),
    },
  ];

  return (
    <PublicRankTable
      caption="Máximos asistentes"
      rows={assists}
      getKey={(assist) => assist.playerId}
      columns={columns}
    />
  );
}
