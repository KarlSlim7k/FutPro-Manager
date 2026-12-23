import { describe, expect, it } from "vitest";
import { safeInternalPath } from "./safe-redirect";

describe("safeInternalPath", () => {
  it.each(["/dashboard", "/dashboard/leagues/mi-liga?tab=equipos&page=2"])("keeps %s", (path) => {
    expect(safeInternalPath(path)).toBe(path);
  });

  it.each([
    null,
    "",
    "dashboard",
    "https://evil.com",
    "javascript:alert(1)",
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "/\n\\evil.com",
    "/.//evil.com",
    "/x/..//evil.com",
  ])("rejects %j", (path) => {
    expect(safeInternalPath(path)).toBe("/dashboard");
  });
});
