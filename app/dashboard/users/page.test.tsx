import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const listUsers = vi.fn();
const profilesResult = vi.fn();

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

vi.mock("@/app/dashboard/users/actions", () => ({
  listUsersViaRpcAction: (...args: unknown[]) => listUsers(...args),
}));

// Los controles son componentes cliente con server actions: aqui solo importa si se montan.
vi.mock("@/components/users/user-admin-controls", () => ({
  UserRoleControls: ({ targetUserId }: { targetUserId: string }) => (
    <i data-role-controls={targetUserId} />
  ),
  UserSuspensionControls: ({ targetUserId }: { targetUserId: string }) => (
    <i data-suspension-controls={targetUserId} />
  ),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "admin-1" } } }) },
    from: () => {
      const chain: Record<string, unknown> = {
        select: () => chain,
        eq: () => chain,
        order: () => chain,
        limit: () => chain,
        maybeSingle: async () => ({ data: { global_role: "super_admin" } }),
        then: (resolve: (v: unknown) => unknown) => resolve(profilesResult()),
      };
      return chain;
    },
  }),
}));

import UsersPage from "./page";

const rpcUser = {
  id: "u-1",
  email: "ana@example.com",
  full_name: "Ana",
  display_name: null,
  avatar_url: null,
  phone: null,
  global_role: "coach",
  is_suspended: true,
  created_at: "2026-01-02T00:00:00Z",
  last_sign_in_at: null,
  league_memberships: 3,
};

async function render() {
  const ui = await UsersPage({ searchParams: Promise.resolve({}) });
  return renderToStaticMarkup(ui);
}

describe("UsersPage", () => {
  beforeEach(() => {
    listUsers.mockReset();
    profilesResult.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("con RPC: la tarjeta movil y la tabla llevan controles y la marca Suspendido", async () => {
    listUsers.mockResolvedValue({ users: [rpcUser], error: null });
    const html = await render();

    expect(html.match(/data-role-controls="u-1"/g)).toHaveLength(2);
    expect(html.match(/data-suspension-controls="u-1"/g)).toHaveLength(2);
    expect(html.match(/Suspendido/g)).toHaveLength(2);
    expect(html).not.toContain("Datos incompletos");
    // El ID se copia con un botón; ya no se lee en pantalla.
    expect(html).toContain('aria-label="Copiar ID de Ana"');
    expect(html).not.toContain(">u-1<");
    expect(html).toContain("1 usuario<");
  });

  it("is_suspended ausente (version vieja) es desconocido: sin Suspender y con '—'", async () => {
    const { is_suspended: _omit, ...legacy } = rpcUser;
    void _omit;
    listUsers.mockResolvedValue({ users: [legacy], error: null });
    const html = await render();

    expect(html).not.toContain("data-suspension-controls");
    expect(html).not.toContain("Suspendido");
    expect(html).toContain("Estado: ");
  });

  it("modo reducido: datos desconocidos como '—', sin 0 ni Suspender, y avisa sin jerga", async () => {
    listUsers.mockResolvedValue({ users: [], error: "boom" });
    profilesResult.mockReturnValue({
      data: [
        {
          id: "u-2",
          full_name: "Beto",
          display_name: null,
          avatar_url: null,
          phone: null,
          global_role: "viewer",
          created_at: "2026-01-02T00:00:00Z",
        },
      ],
      error: null,
    });
    const html = await render();

    expect(html).toContain("Datos incompletos");
    expect(html).not.toMatch(/migraci/i);
    expect(html).not.toContain("data-suspension-controls");
    expect(html).toContain("data-role-controls=\"u-2\"");
    expect(html).toContain("No disponible");
    expect(html).not.toMatch(/<dd[^>]*>0<\/dd>/);
    expect(html).not.toContain("Sin usuarios");
  });

  it("modo reducido con error en profiles: no dice 'Sin usuarios' y lo registra", async () => {
    listUsers.mockResolvedValue({ users: [], error: "boom" });
    profilesResult.mockReturnValue({ data: null, error: { code: "42501", message: "denied" } });
    const html = await render();

    expect(html).toContain("No se pudo cargar la lista de usuarios");
    expect(html).not.toContain("Sin usuarios");
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("profiles"),
      expect.objectContaining({ code: "42501", message: "denied" })
    );
  });

  it("si falla el conteo de un rol no lo cuenta como 0", async () => {
    listUsers.mockImplementation(async (p: { role?: string }) =>
      p.role === "coach"
        ? { users: [], error: "boom" }
        : p.role
          ? { users: [rpcUser], error: null }
          : { users: [rpcUser], error: null }
    );
    const html = await render();

    expect(html).toMatch(/>Entrenador<\/a>/);
    expect(html).not.toContain("Entrenador (0)");
    expect(html).toContain("Consulta (1)");
    // El nombre se traduce; el valor del filtro en la URL no cambia.
    expect(html).toContain('href="/dashboard/users?role=viewer"');
  });
});
