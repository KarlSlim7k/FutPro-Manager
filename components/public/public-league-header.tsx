import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PublicShareButton } from "@/components/public/public-share-button";
import { GlobalSearchTrigger } from "@/components/search/global-search-trigger";
import { formatLeagueLocation } from "@/lib/leagues/format-location";
import { formatLeagueShareText } from "@/lib/social/share-formatter";
import type { League, LeagueStatus } from "@/types/database";

type PublicLeagueHeaderProps = {
  league: Pick<League, "name" | "slug" | "description" | "status"> &
    Partial<Pick<League, "logo_url" | "city" | "state" | "region" | "country">>;
};

const LEAGUE_STATUS_LABELS: Record<LeagueStatus, string> = {
  draft: "Borrador",
  active: "Liga activa",
  archived: "Archivada",
  inactive: "Inactiva",
};

function leagueStatusText(status: LeagueStatus) {
  if (status === "active") return LEAGUE_STATUS_LABELS.active;
  return `Estado: ${LEAGUE_STATUS_LABELS[status] ?? status}`;
}

export function PublicLeagueHeader({ league }: PublicLeagueHeaderProps) {
  const formattedLocation = formatLeagueLocation(league);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-pub-line bg-pub-deep p-5 text-pub-ink sm:p-6">
      <Image
        src="/brand/league-banner-default.png"
        alt=""
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 1024px"
        className="pointer-events-none select-none object-cover object-center"
      />
      {/* Velo plano: deja ver las líneas de cancha del banner sin competir con el texto. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-pub-deep/80" />
      <div className="relative z-10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/explorar"
            className="pub-focus inline-flex min-h-11 items-center gap-2 rounded-lg text-sm text-pub-soft transition-colors duration-150 hover:text-pub-ink"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            <span>Explorar ligas</span>
          </Link>
          <div className="flex items-center gap-2">
            <GlobalSearchTrigger variant="pub" />
            <PublicShareButton
              title={league.name}
              shareText={formatLeagueShareText({
                leagueName: league.name,
                location: formattedLocation,
              })}
              imageUrl={`/liga/${league.slug}/opengraph-image`}
            />
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-3 pt-1 sm:gap-4">
          {league.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element -- logo_url admite cualquier host; next/image exigiría remotePatterns.
            <img
              src={league.logo_url}
              alt={`Logo de ${league.name}`}
              width={64}
              height={64}
              decoding="async"
              className="h-14 w-14 shrink-0 rounded-xl border border-pub-line bg-pub-raised object-contain p-1 sm:h-16 sm:w-16"
            />
          ) : null}
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold break-words text-pub-ink sm:text-4xl">
              {league.name}
            </h1>
            <p className="mt-1 text-sm text-pub-soft">{leagueStatusText(league.status)}</p>
          </div>
        </div>

        {league.description ? (
          <p className="max-w-3xl break-words pt-1 text-sm leading-6 text-pub-soft">
            {league.description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
