"use client";

import Link from "next/link";
import { Star, X } from "lucide-react";
import {
  FAVORITES_STORAGE_KEY,
  removeFavoriteTeam,
  FAVORITES_EVENT,
  type FavoriteTeam,
} from "@/lib/favorites/favorites-storage";
import { useStoredJson } from "@/lib/browser/use-stored-json";

const emptyFavorites: FavoriteTeam[] = [];

export function FavoriteTeamsBar() {
  const { value: storedFavorites, hydrated: mounted } = useStoredJson(
    FAVORITES_STORAGE_KEY, emptyFavorites, FAVORITES_EVENT
  );
  const favorites = Array.isArray(storedFavorites) ? storedFavorites : emptyFavorites;

  if (!mounted || favorites.length === 0) return null;

  return (
    <div className="rounded-2xl border border-pub-line bg-pub-card p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <Star className="h-4 w-4 text-pub-warn" strokeWidth={1.5} aria-hidden />
        <h2 className="text-sm font-medium text-pub-ink">
          Mis equipos favoritos <span className="tabular-nums text-pub-soft">({favorites.length})</span>
        </h2>
      </div>

      <ul className="mt-3 flex flex-wrap gap-2">
        {favorites.map((team) => (
          <li
            key={team.id}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-pub-line bg-pub-raised pl-3 pr-1 transition-colors duration-150 hover:border-pub-line-strong sm:min-h-10"
          >
            {team.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={team.logoUrl}
                alt=""
                className="h-6 w-6 rounded object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/brand/team-placeholder.png"
                alt=""
                className="h-6 w-6 rounded object-cover"
              />
            )}
            <Link
              href={`/liga/${team.leagueSlug}/teams/${team.slug}`}
              className="pub-focus inline-flex min-h-9 items-center rounded text-sm font-medium text-pub-ink transition-colors duration-150 hover:underline"
            >
              {team.name}
            </Link>
            <button
              type="button"
              onClick={() => removeFavoriteTeam(team.id)}
              className="pub-focus inline-flex h-11 w-11 items-center justify-center rounded-md text-pub-muted transition-colors duration-150 hover:bg-pub-line hover:text-pub-bad sm:h-9 sm:w-9"
              title={`Dejar de seguir a ${team.name}`}
              aria-label={`Dejar de seguir a ${team.name}`}
            >
              <X className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
