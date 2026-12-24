import type * as React from "react";
import { cn } from "@/lib/utils";

interface StatsPanelProps {
  /** Se usa para enlazar el panel con su título (aria-labelledby). */
  id: string;
  title: string;
  /** Dato discreto a la derecha del título (por ejemplo, la temporada). */
  aside?: React.ReactNode;
  headingLevel?: "h2" | "h3";
  className?: string;
  children: React.ReactNode;
}

/** Panel oscuro de las pantallas públicas de tabla y estadísticas. */
export function StatsPanel({
  id,
  title,
  aside,
  headingLevel = "h2",
  className,
  children,
}: StatsPanelProps) {
  const Heading = headingLevel;

  return (
    <section
      aria-labelledby={id}
      className={cn("rounded-2xl border border-pub-line bg-pub-card", className)}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 pt-4 sm:px-5 sm:pt-5">
        <Heading id={id} className="font-display text-lg font-medium text-pub-ink">
          {title}
        </Heading>
        {aside ? <p className="text-sm text-pub-muted">{aside}</p> : null}
      </header>
      <div className="px-4 pb-4 pt-3 sm:px-5 sm:pb-5">{children}</div>
    </section>
  );
}
