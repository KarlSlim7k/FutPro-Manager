import { beforeEach, describe, expect, it, vi } from "vitest";
import type { QueuedEvent, QueuedItem, QueuedScore } from "./offline-queue";
import { syncQueue, type SendMatch } from "./sync-queue";

const store = vi.hoisted(() => ({ items: [] as unknown[] }));
vi.mock("@/lib/offline/offline-queue", () => ({
  getQueue: async () => [...store.items],
  removeFromQueue: async (item: QueuedItem) => {
    store.items = store.items.filter((other) => (other as QueuedItem).version !== item.version);
  },
  markRejected: async (item: QueuedItem, reason: string) => {
    store.items = store.items.map((other) =>
      (other as QueuedItem).version === item.version ? { ...item, rejection: reason } : other
    );
  },
}));

const base = {
  userId: "u", leagueSlug: "liga", matchLabel: "A vs B", summary: "x", createdAt: "", rejection: null,
};
const event = (key: string, matchId = "m1"): QueuedEvent => ({
  ...base, kind: "event", key, version: `v-${key}`, matchId,
  values: { team_id: "t", player_id: "p", event_type: "goal", minute: "0", notes: "" },
});
const score = (matchId = "m1"): QueuedScore => ({
  ...base, kind: "score", key: `score:${matchId}`, version: `v-score-${matchId}`, matchId,
  homeScore: 2, awayScore: 1, seenBefore: { homeScore: 0, awayScore: 0, status: "scheduled" },
});
const keys = () => (store.items as QueuedItem[]).map((item) => item.key);
const saveAll = vi.fn<SendMatch>(async (_league, _match, _user, data) => ({
  error: null,
  events: Object.fromEntries(data.events.map((e) => [e.id, { status: "saved" as const }])),
  score: data.score ? { status: "saved" } : null,
}));
const run = (send: SendMatch, includeRejected = false) => syncQueue({ userId: "u", send, includeRejected });

describe("syncQueue", () => {
  beforeEach(() => {
    store.items = [];
    saveAll.mockClear();
  });

  it("sube cada partido por separado y vacía la cola", async () => {
    store.items = [event("e1"), score(), event("e2", "m2")];
    expect(await run(saveAll)).toEqual({ saved: 3, error: null });
    expect(saveAll.mock.calls.map((call) => call[1])).toEqual(["m1", "m2"]);
    expect(store.items).toEqual([]);
  });

  it("manda el resultado solo con el último grupo de eventos", async () => {
    store.items = [score(), ...Array.from({ length: 25 }, (_, i) => event(`e${i}`))];
    expect((await run(saveAll)).saved).toBe(26);
    expect(saveAll.mock.calls.map((call) => [call[3].events.length, call[3].score !== null])).toEqual([
      [20, false],
      [5, true],
    ]);
  });

  it("solo borra lo que el servidor confirmó y se detiene al fallar", async () => {
    store.items = [event("e1"), event("e2"), event("e3", "m2")];
    const send = vi.fn<SendMatch>(async () => ({
      error: null, events: { e1: { status: "saved" }, e2: { status: "failed" } }, score: null,
    }));
    const outcome = await run(send);
    expect(outcome.saved).toBe(1);
    expect(outcome.error).toContain("no pudo guardar");
    expect(send).toHaveBeenCalledTimes(1);
    expect(keys()).toEqual(["e2", "e3"]);
  });

  it("trata como fallo lo que el servidor no menciona", async () => {
    store.items = [event("e1")];
    const outcome = await run(async () => ({ error: null, events: {}, score: null }));
    expect(outcome.error).not.toBeNull();
    expect(keys()).toEqual(["e1"]);
  });

  it("guarda el motivo del rechazo y no lo reenvía salvo que se pida", async () => {
    store.items = [event("e1")];
    const send = vi.fn<SendMatch>(async () => ({
      error: null, events: { e1: { status: "rejected", reason: "Suspendido" } }, score: null,
    }));
    expect(await run(send)).toEqual({ saved: 0, error: null });
    expect((store.items[0] as QueuedItem).rejection).toBe("Suspendido");
    await run(send);
    expect(send).toHaveBeenCalledTimes(1);
    await run(send, true);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("conserva todo si la sesión terminó o la petición falla", async () => {
    store.items = [event("e1")];
    const expired: SendMatch = async () => ({ error: "Tu sesión terminó.", events: {}, score: null });
    expect(await run(expired)).toEqual({ saved: 0, error: "Tu sesión terminó." });
    await expect(run(async () => { throw new TypeError("Failed to fetch"); })).rejects.toThrow();
    expect(keys()).toEqual(["e1"]);
  });
});
