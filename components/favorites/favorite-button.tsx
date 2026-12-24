"use client";

import { Star } from "lucide-react";
import { publicButtonClass } from "@/components/public/public-button";
import {
  FAVORITES_STORAGE_KEY,
  toggleFavoriteTeam,
  FAVORITES_EVENT,
  type FavoriteTeam,
} from "@/lib/favorites/favorites-storage";
import { useStoredJson } from "@/lib/browser/use-stored-json";
import { cn } from "@/lib/utils";

const emptyFavorites: FavoriteTeam[] = [];

interface FavoriteButtonProps {
  team: FavoriteTeam;
  variant?: "badge" | "icon" | "full";
  className?: string;
}

export function FavoriteButton({
  team,
  variant = "badge",
  className = "",
}: FavoriteButtonProps) {
  const { value: storedFavorites, hydrated: mounted } = useStoredJson(
    FAVORITES_STORAGE_KEY, emptyFavorites, FAVORITES_EVENT
  );
  const favorite = Array.isArray(storedFavorites) && storedFavorites.some((item) => item.id === team.id);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavoriteTeam(team);
  };

  if (!mounted) {
    // Mismo tamaño que el botón activo para que no se mueva el resto al hidratar.
    if (variant === "icon") {
      return (
        <button
          type="button"
          disabled
          aria-label="Seguir equipo"
          className={cn(
            "inline-flex h-11 w-11 items-center justify-center rounded-lg text-pub-muted opacity-50 sm:h-9 sm:w-9",
            className
          )}
        >
          <Star className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        </button>
      );
    }
    return (
      <button
        type="button"
        disabled
        className={publicButtonClass({ variant: "secondary", size: "sm", className })}
      >
        <Star className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        <span>Seguir equipo</span>
      </button>
    );
  }

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        title={favorite ? "Quitar de favoritos" : "Seguir equipo"}
        aria-label={favorite ? "Quitar de favoritos" : "Seguir equipo"}
        className={cn(
          "pub-focus inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors duration-150 sm:h-9 sm:w-9",
          favorite
            ? "text-pub-accent hover:text-pub-ink"
            : "text-pub-muted hover:bg-pub-line hover:text-pub-ink",
          className
        )}
      >
        <Star
          className={cn("h-4 w-4", favorite && "fill-pub-accent")}
          strokeWidth={1.5}
          aria-hidden
        />
      </button>
    );
  }

  // Seguir es la acción principal de la ficha de equipo; una vez activo pasa a
  // secundario para que no compita con el resto.
  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={favorite ? "Quitar de favoritos" : "Seguir equipo"}
      className={publicButtonClass({
        variant: favorite ? "secondary" : "primary",
        size: variant === "full" ? "md" : "sm",
        className,
      })}
    >
      <Star
        className={cn("h-4 w-4", favorite && "fill-pub-accent text-pub-accent")}
        strokeWidth={1.5}
        aria-hidden
      />
      <span>{favorite ? "Siguiendo" : "Seguir equipo"}</span>
    </button>
  );
}
