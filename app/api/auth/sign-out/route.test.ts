import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  cookies: [] as { name: string; value: string }[],
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => mocks.cookies, set: vi.fn(), delete: vi.fn() }),
}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { signOut: vi.fn() } }),
}));
vi.mock("@/lib/supabase/env", () => ({
  getSupabaseEnv: () => ({ supabaseUrl: "url", supabasePublishableKey: "key" }),
}));

import { GET } from "./route";

const signOut = () => GET(new NextRequest("https://app.test/api/auth/sign-out"));

describe("GET /api/auth/sign-out", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns to login on the same domain", async () => {
    mocks.cookies = [{ name: "sb-auth-token", value: "x" }];
    const response = await signOut();
    expect(response.headers.get("location")).toBe("https://app.test/login?signed_out=1");
    expect(response.headers.get("set-cookie")).toContain("sb-auth-token=;");
  });

  it("clears leftover Logto cookies and stays on the same domain", async () => {
    mocks.cookies = [{ name: "logto_app", value: "x" }];
    const response = await signOut();
    expect(response.headers.get("location")).toBe("https://app.test/login?signed_out=1");
    expect(response.headers.get("set-cookie")).toContain("logto_app=;");
  });
});
