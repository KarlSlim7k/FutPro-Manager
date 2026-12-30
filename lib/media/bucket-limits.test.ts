import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

/** Límites vigentes: los de la última migración que configura el bucket. */
function bucketLimits() {
  const dir = join(ROOT, "supabase", "migrations");
  const sql = readdirSync(dir)
    .filter((file) => file.endsWith(".sql"))
    .sort()
    .map((file) => readFileSync(join(dir, file), "utf8").replace(/--.*$/gm, ""))
    .filter((text) => /file_size_limit\s*=/.test(text) && text.includes("league-media"))
    .pop();

  const size = sql?.match(/file_size_limit\s*=\s*(\d+)/)?.[1];
  const types = sql?.match(/allowed_mime_types\s*=\s*array\[([^\]]+)\]/)?.[1];
  return {
    maxBytes: Number(size),
    mimeTypes: [...(types ?? "").matchAll(/'([^']+)'/g)].map((m) => m[1]),
  };
}

/** Los archivos de `app/` que suben a Storage con `uploadEntityImage`. */
function uploadActions() {
  const dir = join(ROOT, "app");
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith("actions.ts"))
    .map((file) => readFileSync(join(dir, file), "utf8"))
    .filter((text) => text.includes("uploadEntityImage("));
}

describe("límites del bucket league-media", () => {
  const bucket = bucketLimits();
  const actions = uploadActions();

  it("admite todos los tamaños que la app acepta", () => {
    const sizes = actions.flatMap((text) =>
      [...text.matchAll(/(\d+)\s*\*\s*1024\s*\*\s*1024/g)].map((m) => Number(m[1]) * 1024 * 1024),
    );

    expect(sizes.length).toBeGreaterThanOrEqual(5);
    expect(sizes.filter((size) => size > bucket.maxBytes)).toEqual([]);
  });

  it("admite todos los tipos que la app acepta", () => {
    const types = actions.flatMap((text) =>
      [...text.matchAll(/["']((?:image|video|application)\/[\w.+-]+)["']/g)].map((m) => m[1]),
    );

    expect(types.length).toBeGreaterThan(0);
    expect(types.filter((type) => !bucket.mimeTypes.includes(type))).toEqual([]);
  });
});
