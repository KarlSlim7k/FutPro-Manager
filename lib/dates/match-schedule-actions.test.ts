import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ---- Supabase simulado -------------------------------------------------
type Row = Record<string, unknown>;
type TableResult = { single?: Row | null; list?: Row[] };

const writes: { table: string; op: "insert" | "update"; payload: Row }[] = [];
let tables: Record<string, TableResult> = {};

function builder(table: string) {
  let op: "select" | "insert" | "update" = "select";
  const b: Record<string, unknown> = {};
  for (const name of ["select", "eq", "in", "order", "limit"]) b[name] = () => b;
  b.insert = (payload: Row) => {
    op = "insert";
    writes.push({ table, op: "insert", payload });
    return b;
  };
  b.update = (payload: Row) => {
    op = "update";
    writes.push({ table, op: "update", payload });
    return b;
  };
  b.maybeSingle = async () => ({ data: tables[table]?.single ?? null, error: null });
  b.single = b.maybeSingle;
  b.then = (resolve: (value: unknown) => unknown) =>
    resolve(
      op === "update"
        ? { data: [{ id: "match-1" }], error: null }
        : op === "insert"
          ? { data: null, error: null }
          : { data: tables[table]?.list ?? [], error: null }
    );
  return b;
}

const supabase = {
  auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
  from: (table: string) => builder(table),
};

vi.mock("@/lib/supabase/server", () => ({ createClient: async () => supabase }));
vi.mock("@/lib/audit/create-audit-log", () => ({ createAuditLog: vi.fn(async () => ({ success: true })) }));
vi.mock("@/lib/permissions/league-permissions", () => ({
  getLeaguePermissions: async () => ({ canManageLeague: true, canManageMatches: true }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));

import { createMatchAction, type CreateMatchActionState } from "@/app/dashboard/leagues/[slug]/matches/actions";
import {
  updateMatchAction,
  type UpdateMatchActionState,
} from "@/app/dashboard/leagues/[slug]/matches/[matchId]/edit/actions";
import { isoToMexicoDateTimeLocal } from "./mexico-time";

const originalTz = process.env.TZ;
const zones = ["UTC", "America/Mexico_City", "Asia/Tokyo"];

const createState: CreateMatchActionState = {
  values: { season_id: "", home_team_id: "", away_team_id: "", venue_id: "", scheduled_at: "", round_name: "" },
  fieldErrors: {},
  formError: null,
};
const editState: UpdateMatchActionState = {
  values: { scheduled_at: "", venue_id: "", round_name: "", status: "scheduled" },
  fieldErrors: {},
  formError: null,
};

function createForm(scheduledAt: string) {
  const form = new FormData();
  form.set("season_id", "season-1");
  form.set("home_team_id", "team-a");
  form.set("away_team_id", "team-b");
  form.set("venue_id", "");
  form.set("scheduled_at", scheduledAt);
  form.set("round_name", "Jornada 1");
  return form;
}

function editForm(scheduledAt: string) {
  const form = new FormData();
  form.set("scheduled_at", scheduledAt);
  form.set("venue_id", "");
  form.set("round_name", "Jornada 1");
  form.set("status", "scheduled");
  return form;
}

async function redirected(promise: Promise<unknown>) {
  await expect(promise).rejects.toThrow(/NEXT_REDIRECT/);
}

beforeEach(() => {
  writes.length = 0;
  tables = {
    leagues: { single: { id: "league-1" } },
    seasons: { single: { id: "season-1" } },
    teams: { list: [{ id: "team-a" }, { id: "team-b" }] },
    venues: { single: { id: "venue-1" } },
    matches: { single: { id: "match-1", status: "scheduled" } },
  };
});

afterEach(() => {
  if (originalTz === undefined) delete process.env.TZ;
  else process.env.TZ = originalTz;
});

describe("createMatchAction scheduled_at", () => {
  it("stores 18:00 written in Mexico as 00:00Z of the next day in every server zone", async () => {
    for (const tz of zones) {
      process.env.TZ = tz;
      writes.length = 0;
      await redirected(createMatchAction("liga", createState, createForm("2026-09-20T18:00")));
      const insert = writes.find((w) => w.table === "matches" && w.op === "insert");
      expect(insert?.payload.scheduled_at, tz).toBe("2026-09-21T00:00:00.000Z");
    }
  });

  it("returns what the user typed when the date is not valid, and writes nothing", async () => {
    for (const bad of ["2026-02-31T10:00", "20/09/2026 18:00", "2026-09-20T18:00:00Z"]) {
      writes.length = 0;
      const state = await createMatchAction("liga", createState, createForm(bad));
      expect(state.values.scheduled_at).toBe(bad);
      expect(state.fieldErrors.scheduled_at).toBe("La fecha y hora no son válidas.");
      expect(writes).toHaveLength(0);
    }
  });

  it("keeps the typed value when another validation fails", async () => {
    const form = createForm("2026-09-20T18:00");
    form.set("home_team_id", "");
    const state = await createMatchAction("liga", createState, form);
    expect(state.values.scheduled_at).toBe("2026-09-20T18:00");
    expect(writes).toHaveLength(0);
  });
});

describe("updateMatchAction scheduled_at", () => {
  it("stores 18:00 written in Mexico as 00:00Z of the next day in every server zone", async () => {
    for (const tz of zones) {
      process.env.TZ = tz;
      writes.length = 0;
      await redirected(updateMatchAction("liga", "match-1", editState, editForm("2026-09-20T18:00")));
      const update = writes.find((w) => w.table === "matches" && w.op === "update");
      expect(update?.payload.scheduled_at, tz).toBe("2026-09-21T00:00:00.000Z");
    }
  });

  it("opening and saving without changes does not move the time, however many times", async () => {
    const stored = "2026-09-21T00:00:00+00:00"; // como lo devuelve la base
    for (const tz of zones) {
      process.env.TZ = tz;
      let current = stored;
      for (let i = 0; i < 3; i++) {
        writes.length = 0;
        const formValue = isoToMexicoDateTimeLocal(current);
        expect(formValue).toBe("2026-09-20T18:00");
        await redirected(updateMatchAction("liga", "match-1", editState, editForm(formValue)));
        const update = writes.find((w) => w.table === "matches" && w.op === "update");
        current = String(update?.payload.scheduled_at);
        expect(new Date(current).getTime(), `${tz} #${i}`).toBe(new Date(stored).getTime());
      }
    }
  });

  it("returns what the user typed when the date is not valid, and writes nothing", async () => {
    const state = await updateMatchAction("liga", "match-1", editState, editForm("2026-02-31T10:00"));
    expect(state.values.scheduled_at).toBe("2026-02-31T10:00");
    expect(state.fieldErrors.scheduled_at).toBe("La fecha y hora no son válidas.");
    expect(writes).toHaveLength(0);
  });

  it("keeps the typed value when the status is invalid", async () => {
    const form = editForm("2026-09-20T18:00");
    form.set("status", "finished");
    const state = await updateMatchAction("liga", "match-1", editState, form);
    expect(state.values.scheduled_at).toBe("2026-09-20T18:00");
    expect(writes).toHaveLength(0);
  });
});
