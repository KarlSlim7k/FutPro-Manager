"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { TeamCrest } from "@/components/public/team-crest";
import { MATCH_STATUS_LABELS, isMatchScoreVisible } from "@/lib/labels/status-labels";
import { cn } from "@/lib/utils";
import type { Match, MatchStatus } from "@/types/database";

interface PublicLiveMatchHeaderProps {
  leagueSlug: string;
  initialMatch: Pick<Match, "id" | "status" | "home_score" | "away_score" | "home_team_id" | "away_team_id" | "scheduled_at" | "round_name">;
  homeTeam: { id: string; name: string; slug: string; logo_url: string | null };
  awayTeam: { id: string; name: string; slug: string; logo_url: string | null };
}

type ScoreboardTeam = { id: string; name: string; slug: string; logo_url: string | null };

function ScoreboardTeamBlock({
  team,
  leagueSlug,
  sideLabel,
}: {
  team: ScoreboardTeam;
  leagueSlug: string;
  sideLabel: string;
}) {
  const nameClass =
    "break-words font-display text-base font-medium leading-tight text-pub-ink sm:text-2xl";

  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <TeamCrest name={team.name} logoUrl={team.logo_url} size="xl" />
      {team.slug ? (
        <Link
          href={`/liga/${leagueSlug}/teams/${team.slug}`}
          className={cn(
            nameClass,
            "pub-focus inline-flex min-h-11 items-center rounded-lg px-1 transition-colors duration-150 hover:underline"
          )}
        >
          {team.name}
        </Link>
      ) : (
        <p className={nameClass}>{team.name}</p>
      )}
      <span className="text-sm text-pub-muted">{sideLabel}</span>
    </div>
  );
}

export function PublicLiveMatchHeader({
  leagueSlug,
  initialMatch,
  homeTeam,
  awayTeam,
}: PublicLiveMatchHeaderProps) {
  const [matchStatus, setMatchStatus] = useState<MatchStatus>(initialMatch.status);
  const [homeScore, setHomeScore] = useState<number | null>(initialMatch.home_score);
  const [awayScore, setAwayScore] = useState<number | null>(initialMatch.away_score);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [hasScoreFlash, setHasScoreFlash] = useState<boolean>(false);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`live_match_${initialMatch.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "matches",
          filter: `id=eq.${initialMatch.id}`,
        },
        (payload: { new: Record<string, unknown> }) => {
          const updated = payload.new as Partial<Match>;
          if (updated.status && updated.status !== matchStatus) {
            setMatchStatus(updated.status);
          }
          if (updated.home_score !== undefined && updated.home_score !== homeScore) {
            setHomeScore(updated.home_score);
            setHasScoreFlash(true);
            setTimeout(() => setHasScoreFlash(false), 2500);
          }
          if (updated.away_score !== undefined && updated.away_score !== awayScore) {
            setAwayScore(updated.away_score);
            setHasScoreFlash(true);
            setTimeout(() => setHasScoreFlash(false), 2500);
          }
        }
      )
      .subscribe((status: string) => {
        setIsLiveConnected(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [initialMatch.id, matchStatus, homeScore, awayScore]);

  const isLive = matchStatus === "in_progress";
  const showScore = isMatchScoreVisible(matchStatus);
  // Terminado y programado se leen solos (marcador / "vs" y fecha); el resto
  // necesita avisarlo con insignia.
  const showBadge = matchStatus !== "completed" && matchStatus !== "scheduled";
  const scoreColor = hasScoreFlash ? "text-pub-accent" : "text-pub-ink";

  return (
    <section
      aria-label="Marcador del partido"
      className="rounded-2xl border border-pub-line bg-pub-card p-5 sm:p-8"
    >
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {initialMatch.round_name ? (
            <span className="text-sm font-medium text-pub-soft">{initialMatch.round_name}</span>
          ) : null}
          {showBadge ? (
            <MatchStatusBadge tone="inverse" status={matchStatus} />
          ) : (
            <span className="sr-only">Estado: {MATCH_STATUS_LABELS[matchStatus]}</span>
          )}
        </div>

        {isLive ? (
          <div className="flex items-center gap-2 text-sm text-pub-soft" role="status">
            <span
              aria-hidden="true"
              className={cn(
                "h-2 w-2 shrink-0 rounded-full",
                isLiveConnected ? "bg-pub-accent" : "bg-pub-warn"
              )}
            />
            <span>{isLiveConnected ? "Actualización en tiempo real activa" : "Conectando..."}</span>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 pb-2 pt-6 sm:gap-6 sm:pt-8">
        <ScoreboardTeamBlock team={homeTeam} leagueSlug={leagueSlug} sideLabel="Local" />

        <div className="text-center">
          {showScore ? (
            homeScore !== null && awayScore !== null ? (
              <p
                className="flex items-center justify-center gap-2 font-display text-5xl font-semibold leading-none tabular-nums sm:gap-4 sm:text-7xl lg:text-8xl"
                aria-label={`Marcador: ${homeTeam.name} ${homeScore}, ${awayTeam.name} ${awayScore}`}
              >
                <span aria-hidden="true" className={cn("transition-colors duration-150", scoreColor)}>
                  {homeScore}
                </span>
                <span aria-hidden="true" className="text-3xl font-normal text-pub-muted sm:text-5xl">
                  –
                </span>
                <span aria-hidden="true" className={cn("transition-colors duration-150", scoreColor)}>
                  {awayScore}
                </span>
              </p>
            ) : (
              <p className="text-sm font-medium text-pub-muted sm:text-base">
                Marcador no disponible
              </p>
            )
          ) : (
            <p className="font-display text-4xl font-medium leading-none text-pub-muted sm:text-6xl">vs</p>
          )}
        </div>

        <ScoreboardTeamBlock team={awayTeam} leagueSlug={leagueSlug} sideLabel="Visitante" />
      </div>
    </section>
  );
}
