import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Season } from "@/types/database";

type SeasonOption = Pick<Season, "id" | "name">;

interface StandingsSeasonSelectorProps {
  leagueSlug: string;
  seasons: SeasonOption[];
  selectedSeasonId: string;
  basePath?: string;
  subPath?: string;
  tab?: string;
  theme?: "light" | "dark";
}

export function StandingsSeasonSelector({
  leagueSlug,
  seasons,
  selectedSeasonId,
  basePath = "/dashboard/leagues",
  subPath = "standings",
  tab,
  theme,
}: StandingsSeasonSelectorProps) {
  const isDark = theme === "dark" || (theme === undefined && basePath.startsWith("/liga"));

  return (
    <div
      className={cn("flex flex-wrap", isDark ? "gap-1" : "gap-2")}
      role={isDark ? "group" : undefined}
      aria-label={isDark ? "Temporada" : undefined}
    >
      {seasons.map((season) => {
        const isActive = season.id === selectedSeasonId;
        const tabQuery = tab ? `&tab=${tab}` : "";

        if (isDark) {
          return (
            <Link
              key={season.id}
              href={`${basePath}/${leagueSlug}/${subPath}?seasonId=${season.id}${tabQuery}`}
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "pub-focus inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-medium transition-colors duration-150 sm:min-h-9",
                isActive
                  ? "border-pub-line-strong bg-pub-raised text-pub-ink"
                  : "border-transparent text-pub-soft hover:bg-pub-line hover:text-pub-ink"
              )}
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
            href={`${basePath}/${leagueSlug}/${subPath}?seasonId=${season.id}${tabQuery}`}
            className={`inline-flex min-h-11 items-center rounded-lg border px-3 py-1 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 sm:min-h-9 ${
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
