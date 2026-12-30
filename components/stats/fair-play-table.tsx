import Link from "next/link";
import { Eyebrow } from "@/components/ui/eyebrow";
import { TextLink } from "@/components/ui/text-link";
import { EmptyState } from "@/components/ui/empty-state";
import { PublicRankTable, type PublicRankColumn } from "@/components/stats/public-rank-table";
import type { FairPlayTeamItem, FairPlayPlayerItem } from "@/lib/stats/get-season-stats";

interface FairPlayTableProps {
  teams: FairPlayTeamItem[];
  players: FairPlayPlayerItem[];
  leagueSlug: string;
  basePath?: string;
  theme?: "light" | "dark";
  /** Nivel de los subtítulos de cada sección (pantallas públicas). */
  sectionHeadingLevel?: "h3" | "h4";
}

const linkClass =
  "pub-focus rounded-sm underline-offset-4 transition-colors duration-150 hover:underline";

/** Marca pequeña de tarjeta: lo único con color amarillo o rojo en esta pantalla. */
function CardMark({ kind }: { kind: "yellow" | "red" }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-3.5 w-2.5 rounded-[2px] ${kind === "yellow" ? "bg-yellow-400" : "bg-red-500"}`}
    />
  );
}

function PublicFairPlay({
  teams,
  players,
  leagueSlug,
  basePath,
  Heading,
}: {
  teams: FairPlayTeamItem[];
  players: FairPlayPlayerItem[];
  leagueSlug: string;
  basePath: string;
  Heading: "h3" | "h4";
}) {
  const rank = {
    id: "rank",
    header: "#",
    width: "w-10",
    cell: (_row: unknown, index: number) => <span className="text-pub-muted">{index + 1}</span>,
  };

  const teamColumns: PublicRankColumn<FairPlayTeamItem>[] = [
    rank,
    {
      id: "team",
      header: "Equipo",
      cell: (team) =>
        team.teamSlug ? (
          <Link
            href={`${basePath}/${leagueSlug}/teams/${team.teamSlug}`}
            className={`${linkClass} font-medium text-pub-ink`}
          >
            {team.teamName}
          </Link>
        ) : (
          <span className="font-medium text-pub-ink">{team.teamName}</span>
        ),
    },
    {
      id: "yellow",
      header: (
        <span className="inline-flex items-center gap-1.5">
          <CardMark kind="yellow" />
          Amarillas
        </span>
      ),
      title: "Tarjetas amarillas",
      align: "end",
      width: "w-28",
      cell: (team) => team.yellowCards,
    },
    {
      id: "red",
      header: (
        <span className="inline-flex items-center gap-1.5">
          <CardMark kind="red" />
          Rojas
        </span>
      ),
      title: "Tarjetas rojas",
      align: "end",
      width: "w-24",
      cell: (team) => team.redCards,
    },
    {
      id: "points",
      header: "Puntos",
      title: "Puntos de penalización",
      align: "end",
      highlight: true,
      width: "w-24",
      cell: (team) => team.points,
    },
  ];

  const playerColumns: PublicRankColumn<FairPlayPlayerItem>[] = [
    rank,
    {
      id: "player",
      header: "Jugador",
      cell: (player) => (
        <span className="block min-w-0">
          <Link
            href={`${basePath}/${leagueSlug}/players/${player.playerId}`}
            className={`${linkClass} block font-medium text-pub-ink`}
          >
            {player.playerName}
          </Link>
          <span className="block text-xs text-pub-muted sm:hidden">{player.teamName}</span>
        </span>
      ),
    },
    {
      id: "team",
      header: "Equipo",
      mobile: false,
      cell: (player) => player.teamName,
    },
    {
      id: "yellow",
      header: (
        <span className="inline-flex items-center gap-1.5">
          <CardMark kind="yellow" />
          TA
        </span>
      ),
      title: "Tarjetas amarillas",
      align: "end",
      width: "w-16",
      cell: (player) => player.yellowCards,
    },
    {
      id: "red",
      header: (
        <span className="inline-flex items-center gap-1.5">
          <CardMark kind="red" />
          TR
        </span>
      ),
      title: "Tarjetas rojas",
      align: "end",
      width: "w-16",
      cell: (player) => player.redCards,
    },
    {
      id: "points",
      header: "Puntos",
      title: "Puntos de sanción",
      align: "end",
      highlight: true,
      width: "w-24",
      cell: (player) => player.points,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <Heading className="font-display text-base font-medium text-pub-ink">
          Juego limpio por equipos
        </Heading>
        <p className="text-sm text-pub-muted">
          El equipo con menor puntuación encabeza la tabla (Amarilla: 1 pt, Roja: 3 pts).
        </p>
        <PublicRankTable
          className="mt-2"
          caption="Juego limpio por equipos"
          rows={teams}
          getKey={(team) => team.teamId}
          columns={teamColumns}
        />
      </div>

      {players.length > 0 && (
        <div>
          <Heading className="font-display text-base font-medium text-pub-ink">
            Jugadores con amonestaciones
          </Heading>
          <p className="text-sm text-pub-muted">
            Acumulación individual de tarjetas en la temporada.
          </p>
          <PublicRankTable
            className="mt-2"
            caption="Jugadores con amonestaciones"
            rows={players.slice(0, 20)}
            getKey={(player) => player.playerId}
            columns={playerColumns}
          />
        </div>
      )}
    </div>
  );
}

export function FairPlayTable({
  teams,
  players,
  leagueSlug,
  basePath = "/liga",
  theme,
  sectionHeadingLevel = "h3",
}: FairPlayTableProps) {
  const isDark = theme === "dark" || (theme === undefined && basePath.startsWith("/liga"));

  if (teams.length === 0 && players.length === 0) {
    return (
      <EmptyState
        tone={isDark ? "inverse" : "default"}
        className={isDark ? "border-0 bg-transparent p-0 sm:p-0" : undefined}
        title="Registro disciplinario no disponible"
        description="Aún no se cuenta con el registro de tarjetas amarillas ni rojas para esta temporada."
      />
    );
  }

  if (isDark) {
    return (
      <PublicFairPlay
        teams={teams}
        players={players}
        leagueSlug={leagueSlug}
        basePath={basePath}
        Heading={sectionHeadingLevel}
      />
    );
  }

  return (
    <div className="space-y-8">
      {/* Sección 1: Fair Play por Equipos */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <div>
            <h3 className="text-base font-semibold text-gray-900">Juego limpio por equipos</h3>
            <p className="text-xs text-gray-500">
              El equipo con menor puntuación encabeza la tabla (Amarilla: 1 pt, Roja: 3 pts).
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="min-w-full divide-y text-sm divide-gray-200 bg-white tabular-nums">
            <thead className="bg-gray-50 text-gray-600">
              <tr className="text-left">
                <th scope="col" className="px-4 py-3 w-12 text-center">
                  <Eyebrow as="span">#</Eyebrow>
                </th>
                <th scope="col" className="px-4 py-3">
                  <Eyebrow as="span">Equipo</Eyebrow>
                </th>
                <th scope="col" className="px-4 py-3 text-center" title="Tarjetas amarillas">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-3 w-2.5 rounded-xs bg-amber-400 border border-amber-500 inline-block" />
                    <Eyebrow as="span">Amarillas</Eyebrow>
                  </span>
                </th>
                <th scope="col" className="px-4 py-3 text-center" title="Tarjetas rojas">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-3 w-2.5 rounded-xs bg-rose-600 border border-rose-700 inline-block" />
                    <Eyebrow as="span">Rojas</Eyebrow>
                  </span>
                </th>
                <th scope="col" className="px-4 py-3 text-center" title="Puntos de penalización">
                  <Eyebrow as="span" className="text-gray-900">Puntos</Eyebrow>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {teams.map((team, index) => (
                <tr key={team.teamId} className="transition-colors duration-150 hover:bg-gray-50">
                  <td className="px-4 py-3 text-center font-medium">
                    <span className="text-gray-500">{index + 1}</span>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {team.teamSlug ? (
                      <TextLink href={`${basePath}/${leagueSlug}/teams/${team.teamSlug}`}>
                        {team.teamName}
                      </TextLink>
                    ) : (
                      team.teamName
                    )}
                  </td>
                  <td className={`px-4 py-3 text-center font-medium ${team.yellowCards > 0 ? "text-amber-700" : "text-gray-900"}`}>
                    {team.yellowCards}
                  </td>
                  <td className={`px-4 py-3 text-center font-medium ${team.redCards > 0 ? "text-rose-700" : "text-gray-900"}`}>
                    {team.redCards}
                  </td>
                  <td className="px-4 py-3 text-center font-display font-semibold text-gray-900">
                    {team.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sección 2: Jugadores con más amonestaciones */}
      {players.length > 0 && (
        <div className="space-y-3">
          <div>
            <h3 className="text-base font-semibold text-gray-900">Jugadores con amonestaciones</h3>
            <p className="text-xs text-gray-500">
              Acumulación individual de tarjetas en la temporada.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="min-w-full divide-y text-sm divide-gray-200 bg-white tabular-nums">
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
                  <th scope="col" className="px-4 py-3 text-center" title="Tarjetas amarillas">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-3 w-2.5 rounded-xs bg-amber-400 border border-amber-500 inline-block" />
                      <Eyebrow as="span">TA</Eyebrow>
                    </span>
                  </th>
                  <th scope="col" className="px-4 py-3 text-center" title="Tarjetas rojas">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-3 w-2.5 rounded-xs bg-rose-600 border border-rose-700 inline-block" />
                      <Eyebrow as="span">TR</Eyebrow>
                    </span>
                  </th>
                  <th scope="col" className="px-4 py-3 text-center" title="Puntos de sanción">
                    <Eyebrow as="span" className="text-gray-900">Puntos</Eyebrow>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {players.slice(0, 20).map((player, index) => (
                  <tr key={player.playerId} className="transition-colors duration-150 hover:bg-gray-50">
                    <td className="px-4 py-3 text-center font-medium">
                      <span className="text-gray-500">{index + 1}</span>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      <TextLink href={`${basePath}/${leagueSlug}/players/${player.playerId}`}>
                        {player.playerName}
                      </TextLink>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {player.teamName}
                    </td>
                    <td className={`px-4 py-3 text-center font-medium ${player.yellowCards > 0 ? "text-amber-700" : "text-gray-900"}`}>
                      {player.yellowCards}
                    </td>
                    <td className={`px-4 py-3 text-center font-medium ${player.redCards > 0 ? "text-rose-700" : "text-gray-900"}`}>
                      {player.redCards}
                    </td>
                    <td className="px-4 py-3 text-center font-display font-semibold text-gray-900">
                      {player.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
