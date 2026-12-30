import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Perfil en memoria: lo que la base guardaría para la sesión.
const profile = { global_role: "viewer" };
const metadata: Record<string, unknown> = {};
const profileWrite = vi.fn();

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

vi.mock("@/components/dashboard/sidebar", () => ({
  DashboardSidebar: ({ role }: { role: string }) => <i data-sidebar-role={role} />,
}));
vi.mock("@/components/dashboard/header", () => ({ DashboardHeader: () => null }));
vi.mock("@/components/dashboard/mobile-nav", () => ({ DashboardMobileNav: () => null }));
vi.mock("@/components/offline/offline-status-banner", () => ({ OfflineStatusBanner: () => null }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({
        data: { user: { id: "user-1", email: "ana@example.com", user_metadata: metadata } },
      }),
    },
    from: (table: string) => {
      const chain: Record<string, unknown> = {
        select: () => chain,
        eq: () => chain,
        order: () => chain,
        limit: () => chain,
        maybeSingle: async () => ({ data: table === "profiles" ? { ...profile } : null }),
        then: (resolve: (value: unknown) => unknown) => resolve({ data: [] }),
        update: profileWrite,
      };
      return chain;
    },
  }),
}));

import DashboardLayout from "./layout";

async function sidebarRole() {
  const html = renderToStaticMarkup(await DashboardLayout({ children: null }));
  return html.match(/data-sidebar-role="(\w+)"/)?.[1];
}

describe("rol efectivo del panel", () => {
  beforeEach(() => {
    profileWrite.mockClear();
    profile.global_role = "viewer";
    for (const key of Object.keys(metadata)) delete metadata[key];
  });

  it.each(["league_admin", "team_admin", "referee"])(
    "el rol sale del perfil, no de la preferencia de registro (%s)",
    async (requested) => {
      metadata.role_preference = requested;

      expect(await sidebarRole()).toBe("viewer");
      expect(profileWrite).not.toHaveBeenCalled();
    }
  );

  it("respeta el rol guardado en el perfil", async () => {
    profile.global_role = "referee";
    metadata.role_preference = "league_admin";

    expect(await sidebarRole()).toBe("referee");
    expect(profileWrite).not.toHaveBeenCalled();
  });
});
