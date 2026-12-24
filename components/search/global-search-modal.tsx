"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Trophy, Shield, User, Loader2, X } from "lucide-react";
import type { GlobalSearchResult } from "@/lib/search/global-search";

export const OPEN_SEARCH_EVENT = "futpro_open_search";
const emptyResults: GlobalSearchResult = { leagues: [], teams: [], players: [] };

type SearchVariant = "default" | "pub";

// Las pantallas públicas llevan `data-pub-shell` en su raíz: ahí el diálogo
// se pinta con los tokens `pub-*`; en el dashboard queda como estaba.
function detectVariant(): SearchVariant {
  if (typeof document === "undefined") return "default";
  return document.querySelector("[data-pub-shell]") ? "pub" : "default";
}

const styles = {
  default: {
    overlay:
      "fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 md:p-20 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200",
    panel:
      "w-full max-w-2xl rounded-2xl border border-white/15 bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200 text-white",
    bar: "flex items-center gap-3 border-b border-white/10 px-4 py-3 sm:px-5",
    searchIcon: "h-5 w-5 text-emerald-400 shrink-0",
    input:
      "flex-1 bg-transparent text-sm sm:text-base text-white placeholder-gray-400 focus:outline-none",
    loader: "h-4 w-4 animate-spin text-emerald-400 shrink-0",
    clear: "text-gray-400 hover:text-white transition p-1",
    clearIcon: "h-4 w-4",
    kbd: "hidden sm:inline-block rounded border border-white/20 bg-white/5 px-2 py-0.5 text-[11px] font-mono text-gray-300",
    results: "overflow-y-auto p-4 space-y-4 max-h-[60vh]",
    empty: "py-8 text-center text-sm text-gray-400",
    error: "py-8 text-center text-sm text-gray-300 space-y-3",
    retry:
      "rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold text-emerald-400 transition hover:bg-white/10 hover:text-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400",
    hint: "py-6 text-center text-xs text-gray-400 space-y-1",
    hintSub: "text-gray-500",
    hintKey: "text-emerald-400 font-mono font-semibold",
    group: "space-y-1.5",
    list: "space-y-1",
    leagueLabel: "text-xs font-bold uppercase tracking-wider text-emerald-400 px-2 flex items-center gap-1.5",
    teamLabel: "text-xs font-bold uppercase tracking-wider text-teal-400 px-2 flex items-center gap-1.5",
    playerLabel: "text-xs font-bold uppercase tracking-wider text-cyan-400 px-2 flex items-center gap-1.5",
    labelIcon: "h-3.5 w-3.5",
    item: "w-full flex items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/10 transition group",
    leagueName: "text-sm font-semibold text-white group-hover:text-emerald-300 truncate",
    teamName: "text-sm font-semibold text-white group-hover:text-teal-300 truncate",
    playerName: "text-sm font-semibold text-white group-hover:text-cyan-300 truncate",
    sub: "text-xs text-gray-400 truncate",
    action: "text-xs text-gray-400 group-hover:text-gray-200 shrink-0",
    leagueInitial:
      "h-6 w-6 rounded bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0",
    teamInitial:
      "h-6 w-6 rounded bg-teal-500/20 text-teal-400 flex items-center justify-center text-xs font-bold shrink-0",
    playerInitial:
      "h-6 w-6 rounded bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-bold shrink-0",
  },
  pub: {
    overlay: "fixed inset-0 z-50 flex items-start justify-center bg-pub-deep/80 p-4 sm:p-6 md:p-20",
    panel:
      "flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-pub-line-strong bg-pub-card text-pub-ink",
    bar: "flex items-center gap-3 border-b border-pub-line px-4 py-2 transition-colors duration-150 focus-within:border-pub-accent sm:px-5",
    searchIcon: "h-5 w-5 shrink-0 text-pub-soft",
    input:
      "min-h-11 flex-1 bg-transparent text-base text-pub-ink placeholder:text-pub-muted focus:outline-none",
    loader: "h-4 w-4 shrink-0 animate-spin text-pub-soft",
    clear:
      "pub-focus flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-pub-soft transition-colors duration-150 hover:text-pub-ink",
    clearIcon: "h-4 w-4",
    kbd: "hidden rounded-md border border-pub-line-strong bg-pub-raised px-2 py-0.5 text-xs text-pub-soft sm:inline-block",
    results: "max-h-[60vh] space-y-4 overflow-y-auto p-4",
    empty: "py-8 text-center text-sm text-pub-soft",
    error: "space-y-3 py-8 text-center text-sm text-pub-soft",
    retry:
      "pub-focus min-h-11 rounded-lg border border-pub-line-strong px-4 py-2 text-sm font-medium text-pub-ink transition-colors duration-150 hover:bg-pub-line",
    hint: "space-y-1 py-6 text-center text-sm text-pub-soft",
    hintSub: "text-pub-muted",
    hintKey: "font-medium text-pub-ink",
    group: "space-y-1",
    list: "space-y-1",
    leagueLabel: "flex items-center gap-2 px-2 text-sm font-medium text-pub-soft",
    teamLabel: "flex items-center gap-2 px-2 text-sm font-medium text-pub-soft",
    playerLabel: "flex items-center gap-2 px-2 text-sm font-medium text-pub-soft",
    labelIcon: "h-4 w-4",
    item: "pub-focus group flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors duration-150 hover:bg-pub-line",
    leagueName: "truncate text-sm font-medium text-pub-ink",
    teamName: "truncate text-sm font-medium text-pub-ink",
    playerName: "truncate text-sm font-medium text-pub-ink",
    sub: "truncate text-xs text-pub-muted",
    action: "shrink-0 text-xs text-pub-muted transition-colors duration-150 group-hover:text-pub-soft",
    leagueInitial:
      "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-pub-raised text-xs font-medium text-pub-soft",
    teamInitial:
      "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-pub-raised text-xs font-medium text-pub-soft",
    playerInitial:
      "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-pub-raised text-xs font-medium text-pub-soft",
  },
} as const;

export function GlobalSearchModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [variant, setVariant] = useState<SearchVariant>("default");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setVariant(detectVariant());
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    const handleCustomOpen = () => {
      setVariant(detectVariant());
      setIsOpen(true);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener(OPEN_SEARCH_EVENT, handleCustomOpen);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener(OPEN_SEARCH_EVENT, handleCustomOpen);
    };
  }, []);

  return isOpen ? <SearchDialog variant={variant} onClose={() => setIsOpen(false)} /> : null;
}

function SearchDialog({ onClose, variant }: { onClose: () => void; variant: SearchVariant }) {
  const router = useRouter();
  const s = styles[variant];
  const isPub = variant === "pub";
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState({ query: "", data: emptyResults, failed: false });
  const [retryCount, setRetryCount] = useState(0);
  const searchQuery = query.trim();
  const hasQuery = searchQuery.length >= 2;
  const isLoading = hasQuery && response.query !== searchQuery;
  const results = hasQuery && response.query === searchQuery ? response.data : emptyResults;
  const hasFailed = hasQuery && response.query === searchQuery && response.failed;

  useEffect(() => {
    if (searchQuery.length < 2) return;
    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      let data = emptyResults;
      let failed = false;
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          data = await res.json();
        } else {
          failed = true;
          // Sin el texto buscado: puede incluir nombres de personas.
          console.error("[search] respuesta con error", res.status);
        }
      } catch (error) {
        // Una petición cancelada (nueva búsqueda o cierre del modal) no es un fallo.
        if (!controller.signal.aborted) {
          failed = true;
          console.error("[search] no se pudo completar la búsqueda", error instanceof Error ? error.name : "error");
        }
      } finally {
        if (!controller.signal.aborted) setResponse({ query: searchQuery, data, failed });
      }
    }, 200);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [searchQuery, retryCount]);

  const handleRetry = () => {
    setResponse({ query: "", data: emptyResults, failed: false });
    setRetryCount((count) => count + 1);
  };

  const handleSelect = (href: string) => {
    onClose();
    router.push(href);
  };


  const totalResults =
    results.leagues.length + results.teams.length + results.players.length;

  return (
    <div className={s.overlay} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buscar"
        className={s.panel}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra de entrada de búsqueda */}
        <div className={s.bar}>
          <Search className={s.searchIcon} strokeWidth={isPub ? 1.5 : undefined} aria-hidden />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ligas, equipos o futbolistas..."
            aria-label="Buscar ligas, equipos o futbolistas"
            className={s.input}
          />
          {isLoading ? (
            <Loader2 className={s.loader} aria-hidden />
          ) : query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Borrar búsqueda"
              className={s.clear}
            >
              <X className={s.clearIcon} strokeWidth={isPub ? 1.5 : undefined} aria-hidden />
            </button>
          ) : null}
          <kbd className={s.kbd}>ESC</kbd>
        </div>

        {/* Contenedor de Resultados */}
        <div className={s.results}>
          {hasFailed && (
            <div role="alert" className={s.error}>
              <p>No se pudo completar la búsqueda. Revisa tu conexión e inténtalo de nuevo.</p>
              <button type="button" onClick={handleRetry} className={s.retry}>
                Reintentar
              </button>
            </div>
          )}

          {query.trim().length >= 2 && totalResults === 0 && !isLoading && !hasFailed && (
            <div className={s.empty}>
              No se encontraron resultados para &ldquo;{query}&rdquo;.
            </div>
          )}

          {query.trim().length < 2 && (
            <div className={s.hint}>
              <p>Escribe al menos 2 caracteres para buscar en tiempo real.</p>
              <p className={s.hintSub}>Atajo rápido: Presiona <span className={s.hintKey}>⌘K</span> o <span className={s.hintKey}>Ctrl+K</span> desde cualquier pantalla.</p>
            </div>
          )}

          {/* Ligas */}
          {results.leagues.length > 0 && (
            <div className={s.group}>
              <span className={s.leagueLabel}>
                <Trophy className={s.labelIcon} strokeWidth={isPub ? 1.5 : undefined} aria-hidden /> Ligas
              </span>
              <div className={s.list}>
                {results.leagues.map((league) => (
                  <button
                    key={league.id}
                    type="button"
                    onClick={() => handleSelect(`/liga/${league.slug}`)}
                    className={s.item}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {league.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={league.logoUrl}
                          alt={league.name}
                          className="h-6 w-6 rounded object-contain shrink-0"
                        />
                      ) : (
                        <div className={s.leagueInitial}>
                          {league.name.charAt(0)}
                        </div>
                      )}
                      <span className={s.leagueName}>
                        {league.name}
                      </span>
                    </div>
                    <span className={s.action}>
                      Ver liga →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Equipos */}
          {results.teams.length > 0 && (
            <div className={s.group}>
              <span className={s.teamLabel}>
                <Shield className={s.labelIcon} strokeWidth={isPub ? 1.5 : undefined} aria-hidden /> Equipos
              </span>
              <div className={s.list}>
                {results.teams.map((team) => (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => handleSelect(`/liga/${team.leagueSlug}/teams/${team.slug}`)}
                    className={s.item}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {team.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={team.logoUrl}
                          alt={team.name}
                          className="h-6 w-6 rounded object-contain shrink-0"
                        />
                      ) : (
                        <div className={s.teamInitial}>
                          {team.name.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className={s.teamName}>
                          {team.name}
                        </div>
                        <div className={s.sub}>
                          {team.leagueName}
                        </div>
                      </div>
                    </div>
                    <span className={s.action}>
                      Ver plantilla →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Jugadores */}
          {results.players.length > 0 && (
            <div className={s.group}>
              <span className={s.playerLabel}>
                <User className={s.labelIcon} strokeWidth={isPub ? 1.5 : undefined} aria-hidden /> Jugadores
              </span>
              <div className={s.list}>
                {results.players.map((player) => (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => handleSelect(`/liga/${player.leagueSlug}/players/${player.id}`)}
                    className={s.item}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={s.playerInitial}>
                        {player.fullName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className={s.playerName}>
                          {player.fullName}
                        </div>
                        <div className={s.sub}>
                          {player.position ?? "Posición sin definir"} • {player.leagueName}
                        </div>
                      </div>
                    </div>
                    <span className={s.action}>
                      Ver perfil →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
