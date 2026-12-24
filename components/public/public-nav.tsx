"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type PublicNavProps = {
  leagueSlug: string;
};

export function PublicNav({ leagueSlug }: PublicNavProps) {
  const pathname = usePathname();

  const tabs = [
    { label: "Resumen", href: `/liga/${leagueSlug}` },
    { label: "Tabla de posiciones", href: `/liga/${leagueSlug}/standings` },
    { label: "Estadísticas", href: `/liga/${leagueSlug}/stats` },
    { label: "Partidos", href: `/liga/${leagueSlug}/matches` },
    { label: "Equipos", href: `/liga/${leagueSlug}/teams` },
    { label: "Quiniela", href: `/liga/${leagueSlug}/quiniela` },
  ];

  return (
    <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-pub-line px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      {tabs.map((tab) => {
        const isActive =
          pathname === tab.href ||
          (tab.href !== `/liga/${leagueSlug}` && pathname?.startsWith(`${tab.href}/`));
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "pub-focus -mb-px inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-3.5 py-2 text-sm font-medium transition-colors duration-150 touch-manipulation",
              isActive
                ? "border-pub-accent text-pub-ink"
                : "border-transparent text-pub-soft hover:text-pub-ink"
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
