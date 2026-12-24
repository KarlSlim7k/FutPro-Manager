import Link from "next/link";

interface MatchSeasonOption {
  id: string;
  name: string;
}

interface MatchSeasonSelectorProps {
  leagueSlug: string;
  seasons: MatchSeasonOption[];
  selectedSeasonId: string;
  basePath?: string;
  theme?: "light" | "dark";
}

export function MatchSeasonSelector({
  leagueSlug,
  seasons,
  selectedSeasonId,
  basePath = "/dashboard/leagues",
  theme,
}: MatchSeasonSelectorProps) {
  const isDark = theme === "dark" || (theme === undefined && basePath.startsWith("/liga"));

  return (
    <div className="flex flex-wrap gap-2">
      {seasons.map((season) => {
        const isActive = season.id === selectedSeasonId;

        // Pantallas públicas: tokens pub-*, la temporada activa lleva el verde.
        if (isDark) {
          return (
            <Link
              key={season.id}
              href={`${basePath}/${leagueSlug}/matches?seasonId=${season.id}`}
              aria-current={isActive ? "true" : undefined}
              className={`pub-focus inline-flex min-h-11 items-center rounded-lg border px-3 text-sm transition-colors duration-150 sm:min-h-9 ${
                isActive
                  ? "border-pub-accent bg-pub-raised font-medium text-pub-ink"
                  : "border-pub-line text-pub-soft hover:bg-pub-line hover:text-pub-ink"
              }`}
            >
              {season.name}
            </Link>
          );
        }

        const activeClass = "border-emerald-700 bg-emerald-700 text-white";
        const inactiveClass =
          "border-gray-300 bg-white text-gray-700 hover:border-emerald-600 hover:text-emerald-700";

        return (
          <Link
            key={season.id}
            href={`${basePath}/${leagueSlug}/matches?seasonId=${season.id}`}
            className={`inline-flex min-h-11 items-center rounded-lg border px-3 py-2 text-sm font-medium transition-colors duration-150 sm:min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
              isActive ? activeClass : inactiveClass
            }`}
          >
            {season.name}
          </Link>
        );
      })}
    </div>
  );
}
