import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createAdminClient } from "@/lib/supabase/admin";
import { GET } from "./route";

const cookieStore = vi.hoisted(() => ({
  get: vi.fn(),
  getAll: vi.fn(() => []),
  set: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
vi.mock("@/lib/supabase/env", () => ({
  getSupabaseEnv: () => ({ supabaseUrl: "url", supabasePublishableKey: "key" }),
}));

function setup({
  role,
  createdAt = new Date().toISOString(),
  exchangeError = null,
}: { role?: string; createdAt?: string; exchangeError?: object | null } = {}) {
  cookieStore.get.mockReturnValue(role ? { value: role } : undefined);
  const exchange = vi.fn(async () => ({
    data: {
      user: exchangeError
        ? null
        : { id: "user-1", created_at: createdAt, user_metadata: { full_name: "Ana Pérez" } },
    },
    error: exchangeError,
  }));
  vi.mocked(createServerClient).mockReturnValue({
    auth: { exchangeCodeForSession: exchange },
  } as unknown as ReturnType<typeof createServerClient>);

  const filters: unknown[][] = [];
  const query = {
    eq: (...args: unknown[]) => (filters.push(args), query),
    then: (resolve: (value: { error: null }) => void) => resolve({ error: null }),
  };
  const update = vi.fn(() => query);
  vi.mocked(createAdminClient).mockReturnValue({
    from: () => ({ update }),
  } as unknown as ReturnType<typeof createAdminClient>);
  return { exchange, update, filters };
}

/** `redirect()` lanza un error cuyo digest contiene el destino. */
async function destination(query: string) {
  const error = await GET(new NextRequest(`https://app.test/auth/callback${query}`)).then(
    () => null,
    (err: { digest?: string }) => err
  );
  return error?.digest?.split(";")[2];
}

describe("GET /auth/callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("applies the chosen role and name to a new account", async () => {
    const { exchange, update, filters } = setup({ role: "referee" });
    await expect(destination("?code=abc")).resolves.toBe("/dashboard");
    expect(exchange).toHaveBeenCalledWith("abc");
    expect(update).toHaveBeenCalledWith({ global_role: "referee", display_name: "Ana Pérez" });
    expect(filters).toEqual([["id", "user-1"], ["global_role", "viewer"]]);
    expect(cookieStore.delete).toHaveBeenCalledWith("futpro_role_preference");
  });

  it("does not change the profile of an existing account", async () => {
    const { update } = setup({ role: "league_admin", createdAt: "2026-01-01T00:00:00Z" });
    await expect(destination("?code=abc")).resolves.toBe("/dashboard");
    expect(update).not.toHaveBeenCalled();
  });

  it("ignores roles that cannot be self-assigned", async () => {
    const { update } = setup({ role: "super_admin" });
    await destination("?code=abc");
    expect(update).toHaveBeenCalledWith({ display_name: "Ana Pérez" });
  });

  it("still signs in when the profile cannot be updated", async () => {
    setup({ role: "referee" });
    vi.mocked(createAdminClient).mockImplementation(() => {
      throw new Error("missing key");
    });
    await expect(destination("?code=abc")).resolves.toBe("/dashboard");
  });

  it.each([
    ["?error=access_denied", "/login?error=cancelled"],
    ["?error=server_error", "/login?error=oauth_failed"],
    ["", "/login?error=oauth_failed"],
  ])("handles a return without code (%s)", async (query, expected) => {
    const { exchange } = setup();
    await expect(destination(query)).resolves.toBe(expected);
    expect(exchange).not.toHaveBeenCalled();
  });

  it("returns to login when the code exchange fails", async () => {
    const { update } = setup({ role: "referee", exchangeError: { code: "bad_code" } });
    await expect(destination("?code=abc")).resolves.toBe("/login?error=oauth_failed");
    expect(update).not.toHaveBeenCalled();
  });
});
