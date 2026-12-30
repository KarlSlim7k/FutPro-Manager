import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATIONS = join(process.cwd(), "supabase", "migrations");
const GUARD = "20261230060000_suspended_accounts_api.sql";

const read = (file: string) =>
  readFileSync(join(MIGRATIONS, file), "utf8").replace(/--.*$/gm, "");

describe("bloqueo de cuentas suspendidas", () => {
  it("toda migración posterior que active RLS vuelve a aplicar la protección", () => {
    const missing = readdirSync(MIGRATIONS)
      .filter((file) => file.endsWith(".sql") && file > GUARD)
      .filter((file) => {
        const sql = read(file);
        return (
          /enable\s+row\s+level\s+security/i.test(sql) &&
          !/select\s+public\.guard_suspended_accounts\(\)/i.test(sql)
        );
      });

    expect(missing).toEqual([]);
  });
});
