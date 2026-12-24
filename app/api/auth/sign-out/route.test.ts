import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  cookies: [] as { name: string; value: string }[],
  handleSignOut: vi.fn(async () => "https://logto.test/session/end"),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => mocks.cookies, set: vi.fn(), delete: vi.fn() }),
}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { signOut: vi.fn() } }),
}));
vi.mock("@logto/next/server-actions", () => ({
  default: class {
    handleSignOut = mocks.handleSignOut;
  },
}));
vi.mock("@/app/logto", () => ({ logtoConfig: { appSecret: "s", cookieSecret: "c" } }));
vi.mock("@/lib/supabase/env", () => ({
  getSupabaseEnv: () => ({ supabaseUrl: "url", supabasePublishableKey: "key" }),
}));

import { GET } from "./route";

const signOut = () => GET(new NextRequest("https://app.test/api/auth/sign-out"));

describe("GET /api/auth/sign-out", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns to login on the same domain without going through Logto", async () => {
    mocks.cookies = [{ name: "sb-auth-token", value: "x" }];
    const response = await signOut();
    expect(response.headers.get("location")).toBe("https://app.test/login?signed_out=1");
    expect(response.headers.get("set-cookie")).toContain("sb-auth-token=;");
    expect(mocks.handleSignOut).not.toHaveBeenCalled();
  });

  it("also closes the Logto session when there is one", async () => {
    mocks.cookies = [{ name: "logto_app", value: "x" }];
    const response = await signOut();
    expect(mocks.handleSignOut).toHaveBeenCalledWith("https://app.test/login?signed_out=1");
    expect(response.headers.get("location")).toBe("https://logto.test/session/end");
  });
});
