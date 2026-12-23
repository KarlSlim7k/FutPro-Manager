import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { GET } from "./route";

vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [], set: vi.fn() }),
}));
vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }));
vi.mock("@/lib/supabase/env", () => ({
  getSupabaseEnv: () => ({ supabaseUrl: "url", supabasePublishableKey: "key" }),
}));

function setup(error: object | null = null) {
  const exchange = vi.fn(async () => ({ error }));
  const verify = vi.fn(async () => ({ error }));
  vi.mocked(createServerClient).mockReturnValue({
    auth: { exchangeCodeForSession: exchange, verifyOtp: verify },
  } as unknown as ReturnType<typeof createServerClient>);
  return { exchange, verify };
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

  it("opens the session from a confirmation code", async () => {
    const { exchange } = setup();
    await expect(destination("?code=abc")).resolves.toBe("/dashboard");
    expect(exchange).toHaveBeenCalledWith("abc");
  });

  it("continues to the new password form from a recovery code", async () => {
    setup();
    await expect(destination("?next=/update-password&code=abc")).resolves.toBe("/update-password");
  });

  it("accepts token_hash links, which work on any device", async () => {
    const { verify } = setup();
    await expect(
      destination("?token_hash=h&type=recovery&next=/update-password")
    ).resolves.toBe("/update-password");
    expect(verify).toHaveBeenCalledWith({ token_hash: "h", type: "recovery" });
  });

  it("ignores unsupported link types", async () => {
    const { verify } = setup();
    await expect(destination("?token_hash=h&type=other")).resolves.toBe("/login?error=link_invalid");
    expect(verify).not.toHaveBeenCalled();
  });

  it("does not redirect outside the site", async () => {
    setup();
    await expect(destination("?code=abc&next=//evil.com")).resolves.toBe("/dashboard");
  });

  it.each([
    ["?code=abc", "/login?error=confirm_other_device"],
    ["?token_hash=h&type=email", "/login?error=link_invalid"],
    ["?code=abc&next=/update-password", "/update-password?error=link_invalid"],
  ])("explains a link that cannot open a session (%s)", async (query, expected) => {
    setup({ code: "bad" });
    await expect(destination(query)).resolves.toBe(expected);
  });

  it("handles a return without parameters (expired link)", async () => {
    const { exchange } = setup();
    await expect(destination("")).resolves.toBe("/login?error=link_invalid");
    await expect(destination("?next=/update-password")).resolves.toBe(
      "/update-password?error=link_invalid"
    );
    expect(exchange).not.toHaveBeenCalled();
  });
});
