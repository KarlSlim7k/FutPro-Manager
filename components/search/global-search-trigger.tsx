"use client";

import { Search } from "lucide-react";
import { publicButtonClass } from "@/components/public/public-button";
import { OPEN_SEARCH_EVENT } from "./global-search-modal";

interface GlobalSearchTriggerProps {
  className?: string;
  /**
   * `pub`: botón secundario de las pantallas públicas, mide igual que
   * PublicShareButton (44px en móvil). Solo ícono en pantallas angostas.
   */
  variant?: "button" | "input-lookalike" | "pub";
}

export function GlobalSearchTrigger({
  className = "",
  variant = "input-lookalike",
}: GlobalSearchTriggerProps) {
  const handleClick = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT));
    }
  };

  if (variant === "pub") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={publicButtonClass({
          variant: "secondary",
          size: "sm",
          className: `min-w-11 sm:min-w-0 ${className}`.trim(),
        })}
        title="Buscar (⌘K)"
      >
        <Search className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        <span className="sr-only sm:not-sr-only">Buscar</span>
      </button>
    );
  }

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 p-2 text-gray-300 hover:border-emerald-400/40 hover:bg-white/10 hover:text-white transition active:scale-95 ${className}`}
        title="Buscar (⌘K)"
      >
        <Search className="h-4 w-4" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex h-11 min-w-11 items-center justify-center gap-4 rounded-lg border border-gray-300 bg-white text-sm text-gray-600 transition-colors duration-150 hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 md:h-10 md:justify-between md:px-3 ${className}`.trim()}
      title="Buscador global (⌘K)"
    >
      <span className="flex items-center gap-2">
        <Search className="h-4 w-4" aria-hidden />
        <span className="sr-only md:not-sr-only">Buscar</span>
      </span>
      <kbd className="hidden rounded border border-gray-300 bg-gray-50 px-1.5 py-0.5 text-xs text-gray-600 md:inline-block">
        ⌘K
      </kbd>
    </button>
  );
}
