"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Menu, X, LogOut, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import {
  getActiveNavHref,
  getNavigationForRole,
  getRoleDisplayName,
  type UserDashboardRole,
} from "@/components/dashboard/navigation-config";
import { createClient } from "@/lib/supabase/client";

interface DashboardMobileNavProps {
  role: UserDashboardRole;
  userLabel: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}

export function DashboardMobileNav(props: DashboardMobileNavProps) {
  // `useSearchParams` pide un límite de Suspense; el respaldo es la misma barra sin la query.
  return (
    <Suspense fallback={<MobileNav {...props} search="" />}>
      <MobileNavWithSearch {...props} />
    </Suspense>
  );
}

function MobileNavWithSearch(props: DashboardMobileNavProps) {
  const searchParams = useSearchParams();
  return <MobileNav {...props} search={searchParams.toString()} />;
}

function MobileNav({
  role,
  userLabel,
  displayName,
  avatarUrl,
  search,
}: DashboardMobileNavProps & { search: string }) {
  const pathname = usePathname();
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const { primary, drawer } = getNavigationForRole(role);
  const roleLabel = getRoleDisplayName(role);
  const nameToShow = displayName || userLabel;

  // Cerrar drawer si cambia de ruta
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setDrawerOpen(false);
  }

  // Mientras el drawer está abierto: sin scroll de fondo, foco dentro del
  // diálogo y Escape para cerrar. Al cerrar, el foco vuelve a "Más".
  useEffect(() => {
    if (!drawerOpen) return;

    const moreButton = moreButtonRef.current;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
        return;
      }
      const dialog = dialogRef.current;
      if (event.key !== "Tab" || !dialog) return;

      const focusable = dialog.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)");
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const edge = event.shiftKey ? first : last;

      if (document.activeElement === edge || !dialog.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };

    // En pantallas anchas el drawer se oculta por CSS: se cierra para soltar foco y scroll.
    const desktop = window.matchMedia?.("(min-width: 768px)");
    const handleDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setDrawerOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    desktop?.addEventListener("change", handleDesktop);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      desktop?.removeEventListener("change", handleDesktop);
      document.body.style.overflow = "";
      moreButton?.focus();
    };
  }, [drawerOpen]);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Silenciar error local
    }
    // Redirección completa a /api/auth/sign-out para cerrar la sesión de Supabase en el servidor
    // The API endpoint clears auth cookies and redirects to login; it needs document navigation.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/api/auth/sign-out";
  };

  // Una sola opción activa entre la barra y el drawer.
  const activeHref = getActiveNavHref([...primary, ...drawer], pathname, search);
  const isMoreActive = drawer.some((item) => item.href === activeHref);

  return (
    <>
      {/* Barra de Navegación Inferior Fija (BottomNav) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-800 bg-gray-950/95 pb-[calc(env(safe-area-inset-bottom,0px)+0.25rem)] pt-1.5 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5 items-center px-1">
          {primary.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === activeHref;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-[48px] flex-col items-center justify-center rounded-lg py-1 text-center font-medium transition-colors duration-150 touch-manipulation active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400",
                  isActive
                    ? "text-emerald-400"
                    : "text-gray-300 hover:text-white active:text-white"
                )}
              >
                <Icon className={cn("h-5 w-5", isActive && "stroke-[2.5px]")} aria-hidden />
                {/* 11px: única excepción al mínimo de 12px, para que quepan cinco columnas. */}
                <span className="mt-1 max-w-full truncate px-0.5 text-[11px] leading-tight">
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* Botón Más / Menú */}
          <button
            ref={moreButtonRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-label="Abrir menú secundario"
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center rounded-lg py-1 text-center font-medium transition-colors duration-150 touch-manipulation active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400",
              isMoreActive || drawerOpen
                ? "text-emerald-400"
                : "text-gray-300 hover:text-white active:text-white"
            )}
          >
            <Menu className="h-5 w-5" aria-hidden />
            <span className="mt-1 text-[11px] leading-tight">Más</span>
          </button>
        </div>
      </nav>

      {/* Drawer Móvil (Slide-over desde el fondo/derecha) */}
      {drawerOpen && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menú completo del dashboard"
          className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-sm md:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="flex max-h-[85dvh] w-full flex-col rounded-t-2xl border-t border-gray-800 bg-gray-950 p-5 text-gray-100 shadow-2xl safe-area-pb"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header del Drawer */}
            <div className="flex items-center justify-between border-b border-gray-800 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar src={avatarUrl} fallback={nameToShow} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">
                    {nameToShow}
                  </p>
                  <span className="inline-block rounded bg-emerald-950 px-2 py-0.5 text-xs font-medium text-emerald-400 border border-emerald-800/60">
                    {roleLabel}
                  </span>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar menú"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-gray-300 transition-colors duration-150 hover:bg-gray-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 touch-manipulation"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            {/* Lista de Navegación del Drawer */}
            <div className="min-h-0 flex-1 overflow-y-auto py-3 space-y-1">
              <p className="px-2 pb-1 text-xs font-medium text-gray-400">
                Módulos adicionales
              </p>
              {drawer.map((item) => {
                const Icon = item.icon;
                const isActive = item.href === activeHref;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-[48px] items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 touch-manipulation active:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400",
                      isActive
                        ? "bg-emerald-900/60 text-emerald-300 border border-emerald-700/50"
                        : "text-gray-300 hover:bg-gray-900 hover:text-white"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5 shrink-0" aria-hidden />
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-gray-500" aria-hidden />
                  </Link>
                );
              })}
            </div>

            {/* Footer con Cerrar Sesión */}
            <div className="border-t border-gray-800 pt-3">
              <button
                type="button"
                onClick={handleSignOut}
                disabled={isSigningOut}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-3 text-sm font-medium text-rose-400 transition-colors duration-150 hover:bg-rose-950/40 hover:text-rose-300 active:bg-rose-950/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 touch-manipulation disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                {isSigningOut ? "Cerrando sesión..." : "Cerrar sesión"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
