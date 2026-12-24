"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BrandIcon } from "@/components/ui/brand-icon";
import { cn } from "@/lib/utils";
import {
  getActiveNavHref,
  getNavigationForRole,
  getRoleDisplayName,
  type UserDashboardRole,
} from "@/components/dashboard/navigation-config";

interface DashboardSidebarProps {
  role?: UserDashboardRole;
}

export function DashboardSidebar(props: DashboardSidebarProps) {
  // `useSearchParams` pide un límite de Suspense; el respaldo es el mismo menú sin la query.
  return (
    <Suspense fallback={<SidebarMenu {...props} search="" />}>
      <SidebarWithSearch {...props} />
    </Suspense>
  );
}

function SidebarWithSearch(props: DashboardSidebarProps) {
  const searchParams = useSearchParams();
  return <SidebarMenu {...props} search={searchParams.toString()} />;
}

function SidebarMenu({ role = "viewer", search }: DashboardSidebarProps & { search: string }) {
  const pathname = usePathname();
  const { all: menuItems } = getNavigationForRole(role);
  const roleLabel = getRoleDisplayName(role);
  const activeHref = getActiveNavHref(menuItems, pathname, search);

  return (
    <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-gray-800 md:bg-gray-950 md:text-gray-100">
      <div className="px-6 py-8">
        <Link
          href="/dashboard"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950"
        >
          <BrandIcon variant="flat" decorative />
          <span className="min-w-0 font-display text-base font-semibold text-white">
            FutPro Manager
          </span>
        </Link>
        <p className="mt-3 text-xs text-gray-300">{roleLabel}</p>
      </div>

      {/* min-h-0 + overflow-y-auto: en pantallas bajas el menú hace scroll y todos los enlaces siguen alcanzables.
          pt-1 deja sitio al anillo de foco (2px + 2px de offset) del primer enlace, que el overflow recortaría. */}
      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-6 pt-1 scheme-dark [scrollbar-width:thin]">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.href === activeHref;

          return (
            <Link
              key={item.href + item.label}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950",
                isActive
                  ? "bg-emerald-700 text-white"
                  : "text-gray-300 hover:bg-gray-900 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
