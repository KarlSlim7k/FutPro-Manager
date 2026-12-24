"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Trophy, Target, ShieldAlert, Swords, Zap, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatsTabType = "standings" | "scorers" | "assists" | "clean-sheets" | "fair-play" | "playoffs";

interface SeasonStatsTabsProps {
  currentTab: StatsTabType;
  basePath: string;
  allowedTabs?: StatsTabType[];
  defaultTab?: StatsTabType;
  theme?: "light" | "dark";
}

// `label` y los iconos son del dashboard (tema claro). Las pantallas públicas
// (tema oscuro) usan `publicLabel` y no llevan iconos.
const ALL_TABS: {
  id: StatsTabType;
  label: string;
  publicLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "standings",
    label: "Clasificación General",
    publicLabel: "Clasificación general",
    icon: Trophy,
  },
  {
    id: "playoffs",
    label: "Liguilla / Eliminatorias",
    publicLabel: "Liguilla / eliminatorias",
    icon: Swords,
  },
  {
    id: "scorers",
    label: "Goleo Individual",
    publicLabel: "Goleo individual",
    icon: Target,
  },
  {
    id: "assists",
    label: "Máximos Asistentes",
    publicLabel: "Máximos asistentes",
    icon: Zap,
  },
  {
    id: "clean-sheets",
    label: "Vallas Invictas",
    publicLabel: "Vallas invictas",
    icon: ShieldCheck,
  },
  {
    id: "fair-play",
    label: "Juego Limpio / Tarjetas",
    publicLabel: "Juego limpio / tarjetas",
    icon: ShieldAlert,
  },
];

export function SeasonStatsTabs({
  currentTab,
  basePath,
  allowedTabs,
  defaultTab = "standings",
  theme,
}: SeasonStatsTabsProps) {
  const isDark = theme === "dark" || (theme === undefined && basePath.startsWith("/liga"));
  const searchParams = useSearchParams();

  const tabs = allowedTabs
    ? ALL_TABS.filter((t) => allowedTabs.includes(t.id))
    : ALL_TABS;

  const createTabHref = (tab: StatsTabType) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === defaultTab) {
      params.delete("tab");
    } else {
      params.set("tab", tab);
    }
    const query = params.toString();
    return `${basePath}${query ? `?${query}` : ""}`;
  };

  if (isDark) {
    return (
      <nav
        className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
        aria-label="Tabs de estadísticas"
      >
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;

          return (
            <Link
              key={tab.id}
              href={createTabHref(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "pub-focus inline-flex min-h-11 items-center whitespace-nowrap rounded-lg border px-3 text-sm font-medium transition-colors duration-150 sm:min-h-9",
                isActive
                  ? "border-pub-line-strong bg-pub-raised text-pub-ink"
                  : "border-transparent text-pub-soft hover:bg-pub-line hover:text-pub-ink"
              )}
            >
              {tab.publicLabel}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="border-b border-gray-200">
      <nav className="-mb-px flex space-x-2 sm:space-x-4 overflow-x-auto pb-1 sm:pb-0" aria-label="Tabs de estadísticas">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          const Icon = tab.icon;

          const activeTabClass = "border-emerald-600 text-emerald-700 font-semibold";
          const inactiveTabClass =
            "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700";

          const activeIconClass = "text-emerald-600";
          const inactiveIconClass = "text-gray-400";

          return (
            <Link
              key={tab.id}
              href={createTabHref(tab.id)}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? activeTabClass : inactiveTabClass
              }`}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className={`h-4 w-4 ${isActive ? activeIconClass : inactiveIconClass}`} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
