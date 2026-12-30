import Image from "next/image";
import Link from "next/link";
import { Eyebrow } from "@/components/ui/eyebrow";
import { TextLink } from "@/components/ui/text-link";
import { EmptyState } from "@/components/ui/empty-state";
import { FallbackImage } from "@/components/ui/fallback-image";
import { Trophy, CheckCircle2 } from "lucide-react";
import { MATCH_STAGE_LABELS, MATCH_STATUS_LABELS, isMatchScoreVisible } from "@/lib/labels/status-labels";
import { cn } from "@/lib/utils";
import type { PlayoffBracketData, PlayoffSeries, PlayoffTeam } from "@/lib/playoffs/playoff-utils";

interface PlayoffBracketProps {
  bracket: PlayoffBracketData;
  leagueSlug: string;
  basePath?: string;
  theme?: "light" | "dark";
}

/* -------------------------------------------------------------------------- */
/* Tema claro (dashboard)                                                      */
/* -------------------------------------------------------------------------- */

function TeamRow({
  team,
  score,
  penalties,
  isWinner,
  leagueSlug,
  basePath,
}: {
  team: PlayoffTeam;
  score: number | null;
  penalties: number | null;
  isWinner: boolean;
  leagueSlug: string;
  basePath: string;
}) {
  return (
    <div
      className={`flex items-center justify-between px-3 py-2 transition-colors ${
        isWinner ? "bg-emerald-50/80 font-medium text-gray-900" : "text-gray-700 hover:bg-gray-50"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0 pr-2">
        <div className="relative h-6 w-6 overflow-hidden rounded-full shrink-0 border bg-gray-100 border-gray-200">
          <FallbackImage
            src={team.logo_url}
            alt={team.name}
            width={24}
            height={24}
            className="h-full w-full object-cover"
            fallback={
              <Image src="/brand/team-placeholder.png" alt={team.name} fill className="object-cover" />
            }
          />
        </div>
        <TextLink
          href={`${basePath}/${leagueSlug}/teams/${team.slug}`}
          className={`truncate text-xs sm:text-sm ${
            isWinner ? "text-emerald-950 font-medium" : "text-gray-800"
          }`}
        >
          {team.name}
        </TextLink>
        {isWinner && (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-label="Ganador" />
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0 text-right">
        {penalties !== null && (
          <span className="rounded bg-gray-100 px-1 py-0.5 text-xs font-normal tabular-nums text-gray-600" title="Penales">
            ({penalties}p)
          </span>
        )}
        <span className={`min-w-6 text-center font-display text-base font-semibold tabular-nums ${
          isWinner ? "text-gray-900" : "text-gray-600"
        }`}>
          {score ?? "-"}
        </span>
      </div>
    </div>
  );
}

function MatchSeriesCard({
  series,
  leagueSlug,
  basePath,
  isFinal = false,
}: {
  series: PlayoffSeries;
  leagueSlug: string;
  basePath: string;
  isFinal?: boolean;
}) {
  const cardBorder = isFinal
    ? "border-amber-300"
    : "border-gray-200";

  // Mientras ningún partido de la serie esté en juego o terminado, el 0 de la base no es un marcador real.
  const hasPlayedMatches = series.matches.some((m) => isMatchScoreVisible(m.status));

  const headerBg = isFinal
    ? "bg-amber-50 text-amber-800 border-amber-200"
    : "bg-gray-50 text-gray-600 border-gray-100";

  return (
    <div
      className={`overflow-hidden rounded-xl border bg-white shadow-sm ${cardBorder}`}
    >
      <div className={`flex items-center justify-between gap-2 border-b px-3 py-2 text-xs font-medium ${headerBg}`}>
        <span className="flex items-center gap-1">
          {isFinal && <Trophy className="h-4 w-4" aria-hidden />}
          {isFinal ? "Gran final" : MATCH_STAGE_LABELS[series.stage]}
        </span>
        <span className="font-normal">
          {series.format === "two_legged" ? "Ida y vuelta (global)" : "Partido único"}
        </span>
      </div>

      <div className="divide-y divide-gray-100">
        <TeamRow
          team={series.teamA}
          score={hasPlayedMatches ? series.teamAScore : null}
          penalties={series.teamAPenalties}
          isWinner={series.winnerId === series.teamA.id}
          leagueSlug={leagueSlug}
          basePath={basePath}
        />
        <TeamRow
          team={series.teamB}
          score={hasPlayedMatches ? series.teamBScore : null}
          penalties={series.teamBPenalties}
          isWinner={series.winnerId === series.teamB.id}
          leagueSlug={leagueSlug}
          basePath={basePath}
        />
      </div>

      {/* Partidos individuales de la serie */}
      {series.matches.length > 0 && (
        <div className="flex flex-wrap justify-between gap-2 border-t border-gray-100 bg-gray-50 px-3 text-xs text-gray-600">
          {series.matches.map((m, idx) => (
            <TextLink
              key={m.id}
              href={`${basePath}/${leagueSlug}/matches/${m.id}`}
              className="min-h-11 text-xs text-gray-600 hover:text-emerald-700 sm:min-h-9"
            >
              {series.format === "two_legged" ? (idx === 0 ? "Ida: " : "Vuelta: ") : "Detalle: "}
              <span className="font-medium tabular-nums text-gray-900">
                {isMatchScoreVisible(m.status) ? `${m.home_score} – ${m.away_score}` : MATCH_STATUS_LABELS[m.status]}
              </span>
              {m.status === "in_progress" && (
                <span className="ml-1 text-amber-700">({MATCH_STATUS_LABELS[m.status]})</span>
              )}
            </TextLink>
          ))}
        </div>
      )}
    </div>
  );
}

function LightBracket({
  bracket,
  leagueSlug,
  basePath,
}: {
  bracket: PlayoffBracketData;
  leagueSlug: string;
  basePath: string;
}) {
  return (
    <div className="space-y-6">
      <div className="overflow-x-auto pb-4">
        <div className="min-w-[720px] grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          {/* Columna 1: Cuartos de Final (o Semifinales si no hay cuartos) */}
          {bracket.quarterFinals.length > 0 ? (
            <div className="space-y-4">
              <div className="text-center pb-1 border-b border-gray-200">
                <Eyebrow as="div">Cuartos de final</Eyebrow>
              </div>
              <div className="space-y-4">
                {bracket.quarterFinals.map((series) => (
                  <MatchSeriesCard
                    key={series.id}
                    series={series}
                    leagueSlug={leagueSlug}
                    basePath={basePath}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {/* Columna 2: Semifinales */}
          {bracket.semiFinals.length > 0 ? (
            <div className="space-y-4">
              <div className="text-center pb-1 border-b border-gray-200">
                <Eyebrow as="div">Semifinales</Eyebrow>
              </div>
              <div className="space-y-6">
                {bracket.semiFinals.map((series) => (
                  <MatchSeriesCard
                    key={series.id}
                    series={series}
                    leagueSlug={leagueSlug}
                    basePath={basePath}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {/* Columna 3: Gran Final & Tercer Lugar */}
          <div className="space-y-6">
            {bracket.final && (
              <div className="space-y-2">
                <div className="text-center pb-1 border-b border-amber-300">
                  <Eyebrow as="div" className="inline-flex items-center gap-1.5 text-amber-800">
                    <Trophy className="h-4 w-4" aria-hidden /> Gran final
                  </Eyebrow>
                </div>
                <MatchSeriesCard
                  series={bracket.final}
                  leagueSlug={leagueSlug}
                  basePath={basePath}
                  isFinal
                />
              </div>
            )}

            {bracket.thirdPlace && (
              <div className="space-y-2 pt-2">
                <div className="text-center pb-1 border-b border-gray-200">
                  <Eyebrow as="div">Tercer lugar</Eyebrow>
                </div>
                <MatchSeriesCard
                  series={bracket.thirdPlace}
                  leagueSlug={leagueSlug}
                  basePath={basePath}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Tema oscuro (pantallas públicas)                                            */
/* -------------------------------------------------------------------------- */

function PublicTeamRow({
  team,
  score,
  penalties,
  isWinner,
  leagueSlug,
  basePath,
}: {
  team: PlayoffTeam;
  score: number | null;
  penalties: number | null;
  isWinner: boolean;
  leagueSlug: string;
  basePath: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-11 items-center justify-between gap-2 px-3 transition-colors duration-150",
        isWinner ? "bg-pub-raised" : "hover:bg-pub-line"
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <FallbackImage
          src={team.logo_url}
          alt=""
          width={24}
          height={24}
          className="h-6 w-6 shrink-0 rounded-full object-cover"
          fallback={<span aria-hidden className="h-6 w-6 shrink-0 rounded-full bg-pub-line" />}
        />
        <Link
          href={`${basePath}/${leagueSlug}/teams/${team.slug}`}
          className={cn(
            "pub-focus truncate rounded-sm text-sm underline-offset-4 hover:underline",
            isWinner ? "font-medium text-pub-ink" : "text-pub-soft"
          )}
        >
          {team.name}
        </Link>
        {isWinner && (
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-pub-accent"
            strokeWidth={1.5}
            aria-label="Ganador"
          />
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 tabular-nums">
        {penalties !== null && (
          <span className="text-xs text-pub-muted" title="Penales">
            ({penalties}p)
          </span>
        )}
        <span
          className={cn(
            "min-w-6 text-right font-display text-base font-semibold",
            isWinner ? "text-pub-ink" : "text-pub-soft"
          )}
        >
          {score ?? "-"}
        </span>
      </div>
    </div>
  );
}

function PublicSeriesCard({
  series,
  leagueSlug,
  basePath,
  isFinal = false,
  showStage = true,
}: {
  series: PlayoffSeries;
  leagueSlug: string;
  basePath: string;
  isFinal?: boolean;
  /** Falso cuando el título de la columna ya nombra la fase. */
  showStage?: boolean;
}) {
  // Mientras ningún partido de la serie esté en juego o terminado, el 0 de la base no es un marcador real.
  const hasPlayedMatches = series.matches.some((m) => isMatchScoreVisible(m.status));

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-pub-card",
        isFinal ? "border-pub-line-strong" : "border-pub-line"
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-pub-line px-3 py-2 text-xs text-pub-muted">
        {showStage ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-pub-soft">
            {isFinal && <Trophy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />}
            {isFinal ? "Gran final" : MATCH_STAGE_LABELS[series.stage]}
          </span>
        ) : (
          <span />
        )}
        <span>{series.format === "two_legged" ? "Ida y vuelta (global)" : "Partido único"}</span>
      </div>

      <div className="divide-y divide-pub-line">
        <PublicTeamRow
          team={series.teamA}
          score={hasPlayedMatches ? series.teamAScore : null}
          penalties={series.teamAPenalties}
          isWinner={series.winnerId === series.teamA.id}
          leagueSlug={leagueSlug}
          basePath={basePath}
        />
        <PublicTeamRow
          team={series.teamB}
          score={hasPlayedMatches ? series.teamBScore : null}
          penalties={series.teamBPenalties}
          isWinner={series.winnerId === series.teamB.id}
          leagueSlug={leagueSlug}
          basePath={basePath}
        />
      </div>

      {/* Partidos individuales de la serie */}
      {series.matches.length > 0 && (
        <div className="flex flex-wrap justify-between gap-x-3 border-t border-pub-line px-3 text-xs text-pub-muted">
          {series.matches.map((m, idx) => (
            <Link
              key={m.id}
              href={`${basePath}/${leagueSlug}/matches/${m.id}`}
              className="pub-focus inline-flex min-h-11 items-center rounded-sm underline-offset-4 transition-colors duration-150 hover:text-pub-ink hover:underline sm:min-h-9"
            >
              <span>
                {series.format === "two_legged" ? (idx === 0 ? "Ida: " : "Vuelta: ") : "Detalle: "}
                <span className="font-medium tabular-nums text-pub-soft">
                  {isMatchScoreVisible(m.status)
                    ? `${m.home_score} - ${m.away_score}`
                    : MATCH_STATUS_LABELS[m.status]}
                </span>
                {m.status === "in_progress" && (
                  <span className="ml-1 text-pub-bad">({MATCH_STATUS_LABELS[m.status]})</span>
                )}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

interface PublicRound {
  id: string;
  title: string;
  /** Si el título de la columna ya nombra la fase, la tarjeta no la repite. */
  showStage: boolean;
  cards: { series: PlayoffSeries; isFinal?: boolean }[];
}

function PublicBracket({
  bracket,
  leagueSlug,
  basePath,
}: {
  bracket: PlayoffBracketData;
  leagueSlug: string;
  basePath: string;
}) {
  const rounds: PublicRound[] = [];

  if (bracket.quarterFinals.length > 0) {
    rounds.push({
      id: "quarter-finals",
      title: "Cuartos de final",
      showStage: false,
      cards: bracket.quarterFinals.map((series) => ({ series })),
    });
  }

  if (bracket.semiFinals.length > 0) {
    rounds.push({
      id: "semi-finals",
      title: "Semifinales",
      showStage: false,
      cards: bracket.semiFinals.map((series) => ({ series })),
    });
  }

  const finalCards: PublicRound["cards"] = [];
  if (bracket.final) finalCards.push({ series: bracket.final, isFinal: true });
  if (bracket.thirdPlace) finalCards.push({ series: bracket.thirdPlace });
  if (finalCards.length > 0) {
    rounds.push({
      id: "final",
      title: bracket.final && bracket.thirdPlace ? "Final y tercer lugar" : bracket.final ? "Gran final" : "Tercer lugar",
      showStage: true,
      cards: finalCards,
    });
  }

  // Con una sola fase (por ejemplo, solo cuartos) las series usan todo el ancho.
  // Con varias fases cada una es una columna del cuadro, y en móvil se apilan.
  const isSingleRound = rounds.length === 1;
  const columnsClass =
    rounds.length >= 3 ? "md:grid-cols-3" : rounds.length === 2 ? "md:grid-cols-2" : "";

  return (
    <div className={cn("grid gap-8", columnsClass)}>
      {rounds.map((round) => (
        <section key={round.id} aria-labelledby={`playoff-${round.id}`} className="space-y-3">
          <h3
            id={`playoff-${round.id}`}
            className="border-b border-pub-line pb-2 font-display text-base font-medium text-pub-ink"
          >
            {round.title}
          </h3>
          <div
            className={cn(
              "grid gap-3",
              isSingleRound ? "sm:grid-cols-2 lg:grid-cols-4" : "content-center"
            )}
          >
            {round.cards.map(({ series, isFinal }) => (
              <PublicSeriesCard
                key={series.id}
                series={series}
                leagueSlug={leagueSlug}
                basePath={basePath}
                isFinal={isFinal}
                showStage={round.showStage}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function PlayoffBracket({
  bracket,
  leagueSlug,
  basePath = "/liga",
  theme,
}: PlayoffBracketProps) {
  const isDark = theme === "dark" || (theme === undefined && basePath.startsWith("/liga"));
  if (!bracket.hasPlayoffs) {
    return (
      <EmptyState
        tone={isDark ? "inverse" : "default"}
        className={isDark ? "border-0 bg-transparent p-0 sm:p-0" : undefined}
        title="Sin fase final programada"
        description="Aún no se han programado partidos de liguilla o eliminación directa (cuartos, semifinales o final) para esta temporada."
      />
    );
  }

  return isDark ? (
    <PublicBracket bracket={bracket} leagueSlug={leagueSlug} basePath={basePath} />
  ) : (
    <LightBracket bracket={bracket} leagueSlug={leagueSlug} basePath={basePath} />
  );
}
