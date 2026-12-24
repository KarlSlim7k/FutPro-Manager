"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Eyebrow } from "@/components/ui/eyebrow";
import { BrandIcon } from "@/components/ui/brand-icon";
import { cn } from "@/lib/utils";
import {
  getNavigationForRole,
  getRoleDisplayName,
  type UserDashboardRole,
} from "@/components/dashboard/navigation-config";

interface DashboardSidebarProps {
  role?: UserDashboardRole;
}

export function DashboardSidebar({ role = "viewer" }: DashboardSidebarProps) {
  const pathname = usePathname();
  const { all: menuItems } = getNavigationForRole(role);
  const roleLabel = getRoleDisplayName(role);

  return (
    <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-gray-800 md:bg-gray-950 md:text-gray-100">
      <div className="px-6 py-8">
        <Link href="/dashboard" className="flex items-center gap-3">
          <BrandIcon />
          <div className="min-w-0">
            <Eyebrow className="tracking-[0.16em] text-emerald-400">
              FutPro Manager
            </Eyebrow>
            <h2 className="mt-0.5 text-base font-semibold text-white">Dashboard</h2>
          </div>
        </Link>
        <p className="mt-3 text-xs text-emerald-400/80 font-medium">
          {roleLabel}
        </p>
      </div>

      {/* min-h-0 + overflow-y-auto: en pantallas bajas el menú hace scroll y todos los enlaces siguen alcanzables.
          pt-1 deja sitio al anillo de foco (2px + 2px de offset) del primer enlace, que el overflow recortaría. */}
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-6 pt-1 scheme-dark [scrollbar-width:thin]">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.exact || item.href === "/dashboard"
              ? pathname === item.href
              : pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));

          return (
            <Link
              key={item.href + item.label}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950",
                isActive
                  ? "bg-emerald-700 text-white font-semibold"
                  : "text-gray-400 hover:bg-gray-900 hover:text-white"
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
