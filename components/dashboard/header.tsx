"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/notifications/notification-bell";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { GlobalSearchTrigger } from "@/components/search/global-search-trigger";
import type { UserNotification } from "@/types/database";

interface DashboardHeaderProps {
  userLabel: string;
  avatarUrl?: string | null;
  displayName?: string | null;
  notifications?: UserNotification[];
}

export function DashboardHeader({
  userLabel,
  avatarUrl,
  displayName,
  notifications = [],
}: DashboardHeaderProps) {
  const supabase = useMemo(() => createClient(), []);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignOut = async () => {
    setError(null);
    setIsLoading(true);

    try {
      await supabase.auth.signOut();
    } catch {
      // Silenciar error del cliente
    }

    // Redirección completa a /api/auth/sign-out para cerrar la sesión de Supabase en el servidor
    // The API endpoint clears auth cookies and redirects to login; it needs document navigation.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/api/auth/sign-out";
  };

  const nameToShow = displayName || userLabel;

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="flex items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <Link
          href="/dashboard/profile"
          className="group flex min-w-0 items-center gap-3 rounded-lg p-1 transition-colors duration-150 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          title="Ver y editar mi perfil"
        >
          <Avatar src={avatarUrl} fallback={nameToShow} size="md" />
          <div className="min-w-0">
            <span className="block truncate text-sm font-medium text-gray-900 group-hover:text-emerald-700">
              {nameToShow}
            </span>
            <p className="text-xs text-gray-600">Editar perfil</p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <GlobalSearchTrigger />
          <NotificationBell notifications={notifications} />
          {error ? (
            <p className="text-xs text-red-600 sm:text-sm">{error}</p>
          ) : null}
          <Button
            variant="secondary"
            onClick={handleSignOut}
            disabled={isLoading}
            className="hidden whitespace-nowrap md:inline-flex"
          >
            {isLoading ? "Cerrando sesión..." : "Cerrar sesión"}
          </Button>
        </div>
      </div>
    </header>
  );
}
