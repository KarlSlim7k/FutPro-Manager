import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  user: null as { id: string } | null,
  suspended: false,
  signOut: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getUser: async () => ({ data: { user: mocks.user } }), signOut: mocks.signOut },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: { is_suspended: mocks.suspended } }) }),
      }),
    }),
  }),
}));
vi.mock("@/lib/supabase/env", () => ({
  getSupabaseEnv: () => ({ supabaseUrl: "url", supabasePublishableKey: "key" }),
}));

import { proxy } from "./proxy";

const visit = async (path: string, cookie = "") => {
  const response = await proxy(new NextRequest(`https://app.test${path}`, { headers: { cookie } }));
  return response.headers.get("location");
};

describe("proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = null;
    mocks.suspended = false;
  });

  it("sends visitors without a Supabase session to login", async () => {
    expect(await visit("/dashboard")).toBe("https://app.test/login");
    expect(await visit("/login")).toBeNull();
  });

  it("does not treat a leftover Logto cookie as a session", async () => {
    expect(await visit("/dashboard", "logto_app=x")).toBe("https://app.test/login");
    expect(await visit("/login", "logto_app=x")).toBeNull();
  });

  it("lets signed-in users into the dashboard and away from login", async () => {
    mocks.user = { id: "u1" };
    expect(await visit("/dashboard")).toBeNull();
    expect(await visit("/login")).toBe("https://app.test/dashboard");
    expect(await visit("/login?signed_out=1")).toBeNull();
  });

  it("signs out suspended users", async () => {
    mocks.user = { id: "u1" };
    mocks.suspended = true;
    expect(await visit("/dashboard")).toBe("https://app.test/login?suspended=1");
    expect(mocks.signOut).toHaveBeenCalled();
  });
});
