"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Shield } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PublicButton } from "@/components/public/public-button";

export type LeagueExplorerItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  status: string;
};

export function LeagueSearchExplorer({
  initialLeagues,
  initialQuery = "",
}: {
  initialLeagues: LeagueExplorerItem[];
  initialQuery?: string;
}) {
  const [search, setSearch] = useState(initialQuery);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return initialLeagues;
    return initialLeagues.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        (l.description && l.description.toLowerCase().includes(q)) ||
        l.slug.toLowerCase().includes(q)
    );
  }, [initialLeagues, search]);

  // Con pocas ligas, una columna de filas; con más, dos columnas en escritorio.
  const twoColumns = filtered.length > 3;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full max-w-md">
          <input
            type="search"
            aria-label="Buscar liga"
            placeholder="Buscar liga o palabra clave"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pub-focus h-11 w-full rounded-lg border border-pub-line-strong bg-pub-raised pl-10 pr-4 text-base text-pub-ink transition-colors duration-150 placeholder:text-pub-muted hover:border-pub-muted focus-visible:border-pub-accent sm:text-sm"
          />
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-pub-muted">
            <Search className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </div>
        </div>
        <p className="text-sm tabular-nums text-pub-soft" aria-live="polite">
          {filtered.length === initialLeagues.length
            ? `${initialLeagues.length} ${initialLeagues.length === 1 ? "liga activa" : "ligas activas"}`
            : `${filtered.length} de ${initialLeagues.length} ligas`}
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          tone="inverse"
          title={`No se encontraron ligas con "${search}"`}
          description="Intenta con otro término de búsqueda o revisa la ortografía."
          action={
            <PublicButton variant="secondary" onClick={() => setSearch("")}>
              Limpiar búsqueda
            </PublicButton>
          }
        />
      ) : (
        <ul className={twoColumns ? "grid gap-3 lg:grid-cols-2" : "grid gap-3"}>
          {filtered.map((league) => (
            <li key={league.id}>
              <Link
                href={`/liga/${league.slug}`}
                className="pub-focus group flex h-full items-center gap-4 rounded-2xl border border-pub-line bg-pub-card p-4 transition-colors duration-150 hover:border-pub-line-strong hover:bg-pub-raised sm:p-5"
              >
                {league.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={league.logo_url}
                    alt={`Logo de ${league.name}`}
                    className="h-12 w-12 shrink-0 rounded-xl border border-pub-line bg-pub-raised object-contain p-1"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-pub-line bg-pub-raised text-pub-soft">
                    <Shield className="h-6 w-6" strokeWidth={1.5} aria-hidden />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-display text-lg font-medium text-pub-ink">
                    {league.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm leading-6 text-pub-soft">
                    {league.description ||
                      "Consulta partidos, tabla de posiciones y estadísticas de esta liga."}
                  </p>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-pub-soft transition-colors duration-150 group-hover:text-pub-ink">
                  <span className="hidden sm:inline">Ver liga</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  <span className="sr-only sm:hidden">Ver liga</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
