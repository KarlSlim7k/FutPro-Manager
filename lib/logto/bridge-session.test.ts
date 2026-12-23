import { inspect } from "node:util";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getLogtoContext } from "@logto/next/server-actions";
import { createServerClient } from "@supabase/ssr";
import { createAdminClient } from "@/lib/supabase/admin";
import { bridgeSupabaseSession } from "./bridge-session";

vi.mock("@logto/next/server-actions", () => ({ getLogtoContext: vi.fn() }));
vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }));
vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    get: () => undefined,
    getAll: () => [],
    set: vi.fn(),
    delete: vi.fn(),
  }),
}));
vi.mock("@/lib/supabase/env", () => ({
  getSupabaseEnv: () => ({ supabaseUrl: "url", supabasePublishableKey: "key" }),
}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

const personalData = [
  "ana@example.com",
  "Ana Pérez",
  "+525512345678",
  "logto-sub-123",
  "auth-user-456",
];
const [email, name, phone, sub, userId] = personalData;

// Error como los de Supabase/PostgREST: el texto libre repite datos del usuario.
const leakyError = {
  name: "AuthApiError",
  code: "some_code",
  status: 400,
  message: `Email address "${email}" is invalid`,
  details: `Key (logto_sub)=(${sub}) already exists.`,
};

function mockAdmin({ verifyError = null as typeof leakyError | null } = {}) {
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: async () => ({ data: null, error: leakyError }),
    upsert: async () => ({ error: leakyError }),
  };
  vi.mocked(createAdminClient).mockReturnValue({
    from: () => query,
    auth: {
      admin: {
        listUsers: async () => ({ data: { users: [] }, error: leakyError }),
        createUser: async () => ({ data: { user: { id: userId } }, error: null }),
        generateLink: async () => ({
          data: { properties: { hashed_token: "hash" }, user: { id: userId } },
          error: null,
        }),
      },
    },
  } as unknown as ReturnType<typeof createAdminClient>);
  vi.mocked(createServerClient).mockReturnValue({
    auth: { verifyOtp: async () => ({ error: verifyError }) },
  } as unknown as ReturnType<typeof createServerClient>);
}

describe("bridgeSupabaseSession logging", () => {
  const logged: string[] = [];

  beforeEach(() => {
    logged.length = 0;
    for (const method of ["log", "warn", "error"] as const) {
      vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
        logged.push(inspect(args, { depth: Infinity }));
      });
    }
    vi.mocked(getLogtoContext).mockResolvedValue({
      isAuthenticated: true,
      claims: { sub, email, email_verified: true, name, phone_number: phone },
      userInfo: { sub, email, name, phone_number: phone },
    } as unknown as Awaited<ReturnType<typeof getLogtoContext>>);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function expectNoPersonalData() {
    const output = logged.join("\n");
    for (const value of personalData) {
      expect(output).not.toContain(value);
    }
  }

  it("does not log claims, email or ids on a successful sign-in", async () => {
    mockAdmin();

    await expect(bridgeSupabaseSession()).resolves.toEqual({
      success: true,
      email,
      authUserId: userId,
    });
    expect(logged.join("\n")).toContain("some_code");
    expectNoPersonalData();
  });

  it("logs only the error code when an error message quotes the email", async () => {
    mockAdmin({ verifyError: leakyError });

    await expect(bridgeSupabaseSession()).resolves.toEqual({
      success: false,
      error: leakyError.message,
    });
    expect(logged.join("\n")).toContain("Error verifying OTP");
    expectNoPersonalData();
  });
});
