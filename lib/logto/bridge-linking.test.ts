import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLogtoContext } from "@logto/next/server-actions";
import { createServerClient } from "@supabase/ssr";
import { createAdminClient } from "@/lib/supabase/admin";
import { bridgeSupabaseSession } from "./bridge-session";

vi.mock("@logto/next/server-actions", () => ({ getLogtoContext: vi.fn() }));
vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }));
vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({ get: () => undefined, getAll: () => [], set: vi.fn(), delete: vi.fn() }),
}));
vi.mock("@/lib/supabase/env", () => ({
  getSupabaseEnv: () => ({ supabaseUrl: "url", supabasePublishableKey: "key" }),
}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

type User = { id: string; email: string; email_confirmed_at?: string };
const victim: User = { id: "victim", email: "victim@example.com", email_confirmed_at: "2026-01-01" };

function setup({
  verified,
  email = victim.email,
  users = [victim],
  linkedId = null as string | null,
  getUserError = null as { status: number } | null,
  linkUserId = undefined as string | undefined,
}: {
  verified?: boolean;
  email?: string;
  users?: User[];
  linkedId?: string | null;
  getUserError?: { status: number } | null;
  linkUserId?: string;
}) {
  vi.mocked(getLogtoContext).mockResolvedValue({
    isAuthenticated: true,
    claims: { sub: "sub", email, email_verified: verified },
  } as unknown as Awaited<ReturnType<typeof getLogtoContext>>);

  const spies = {
    deleteProfile: vi.fn(),
    upsert: vi.fn(async () => ({ error: null })),
    createUser: vi.fn(async () => ({ data: { user: { id: "new" } }, error: null })),
    updateUserById: vi.fn(async () => ({ error: null })),
    generateLink: vi.fn(async (args: { email: string }) => ({
      data: {
        properties: { hashed_token: "hash" },
        user: { id: linkUserId ?? users.find((u) => u.email === args.email)?.id ?? "new" },
      },
      error: null,
    })),
    verifyOtp: vi.fn(async () => ({ error: null })),
  };

  const from = () => {
    let column = "";
    const query = {
      select: () => query,
      eq: (name: string) => ((column = name), query),
      maybeSingle: async () => ({
        data: column === "logto_sub" && linkedId ? { id: linkedId, email } : null,
        error: null,
      }),
      upsert: spies.upsert,
      update: () => ({ eq: async () => ({ error: null }) }),
      delete: () => (spies.deleteProfile(), { eq: async () => ({ error: null }) }),
    };
    return query;
  };

  vi.mocked(createAdminClient).mockReturnValue({
    from,
    auth: {
      admin: {
        ...spies,
        listUsers: async () => ({ data: { users }, error: null }),
        getUserById: async (id: string) => ({
          data: { user: getUserError ? null : (users.find((u) => u.id === id) ?? null) },
          error: getUserError,
        }),
      },
    },
  } as unknown as ReturnType<typeof createAdminClient>);
  vi.mocked(createServerClient).mockReturnValue({
    auth: { verifyOtp: spies.verifyOtp },
  } as unknown as ReturnType<typeof createServerClient>);
  return spies;
}

describe("bridgeSupabaseSession account linking", () => {
  beforeEach(() => {
    for (const method of ["log", "warn", "error"] as const) {
      vi.spyOn(console, method).mockImplementation(() => {});
    }
  });
  afterEach(() => vi.restoreAllMocks());

  it.each([false, undefined])("does not link or create accounts when email_verified is %s", async (verified) => {
    const spies = setup({ verified });
    await expect(bridgeSupabaseSession()).resolves.toMatchObject({ success: false, code: "email_unverified" });
    expect(spies.upsert).not.toHaveBeenCalled();
    expect(spies.createUser).not.toHaveBeenCalled();
    expect(spies.verifyOtp).not.toHaveBeenCalled();
  });

  it("links a confirmed account by verified email and keeps its password", async () => {
    const spies = setup({ verified: true });
    await expect(bridgeSupabaseSession()).resolves.toMatchObject({ success: true, authUserId: "victim" });
    expect(spies.updateUserById).not.toHaveBeenCalled();
  });

  it("replaces the password of an unconfirmed account before linking it", async () => {
    const spies = setup({ verified: true, users: [{ id: "victim", email: victim.email }] });
    await expect(bridgeSupabaseSession()).resolves.toMatchObject({ success: true });
    expect(spies.updateUserById).toHaveBeenCalledWith("victim", {
      password: expect.stringMatching(/^.{40,72}$/),
      email_confirm: true,
    });
  });

  it("opens the session of the linked account, not of the email reported by Logto", async () => {
    const own: User = { id: "own", email: "own@example.com", email_confirmed_at: "2026-01-01" };
    const spies = setup({ verified: false, users: [victim, own], linkedId: "own" });
    await expect(bridgeSupabaseSession()).resolves.toMatchObject({ success: true, authUserId: "own" });
    expect(spies.generateLink).toHaveBeenCalledWith({ type: "magiclink", email: "own@example.com" });
  });

  it("refuses a magic link issued for another user", async () => {
    const spies = setup({ verified: true, linkUserId: "someone-else" });
    await expect(bridgeSupabaseSession()).resolves.toMatchObject({ success: false });
    expect(spies.verifyOtp).not.toHaveBeenCalled();
  });

  it("keeps the profile when loading the auth user fails temporarily", async () => {
    const spies = setup({ verified: true, linkedId: "victim", getUserError: { status: 503 } });
    await expect(bridgeSupabaseSession()).resolves.toMatchObject({ success: false });
    expect(spies.deleteProfile).not.toHaveBeenCalled();
  });

  it("still cleans up a profile whose auth user no longer exists", async () => {
    const spies = setup({ verified: true, linkedId: "gone", getUserError: { status: 404 } });
    await expect(bridgeSupabaseSession()).resolves.toMatchObject({ success: true });
    expect(spies.deleteProfile).toHaveBeenCalledOnce();
  });
});
