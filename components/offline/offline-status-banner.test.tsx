// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import type { SyncOfflineResult } from "@/app/dashboard/leagues/[slug]/matches/[matchId]/offline/actions";
import { OfflineStatusBanner } from "./offline-status-banner";

const mocks = vi.hoisted(() => ({
  events: vi.fn(), score: vi.fn(), sync: vi.fn(),
  markEvent: vi.fn(), markScore: vi.fn(), clear: vi.fn(),
}));
vi.mock("@/lib/offline/offline-store", () => ({
  getUnsyncedEvents: mocks.events, getUnsyncedScore: mocks.score,
  markEventAsSynced: mocks.markEvent, markScoreAsSynced: mocks.markScore,
  clearAllOfflineSynced: mocks.clear,
}));
vi.mock("@/app/dashboard/leagues/[slug]/matches/[matchId]/offline/actions", () => ({
  syncOfflineMatchDataAction: mocks.sync,
}));

describe("OfflineStatusBanner", () => {
  let container: HTMLDivElement;
  let root: Root;
  let online: boolean;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    online = false;
    vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
    mocks.events.mockResolvedValue([{ id: "event-1", matchId: "match-1", eventType: "goal", synced: false }]);
    mocks.score.mockResolvedValue(null);
    mocks.markEvent.mockResolvedValue(undefined);
    mocks.clear.mockResolvedValue(undefined);
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });
  afterEach(async () => {
    await act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const mount = async () => {
    await act(() => root.render(<OfflineStatusBanner leagueSlug="league" matchId="match-1" />));
    await act(() => vi.advanceTimersByTimeAsync(5));
  };
  const reconnect = async () => {
    await act(() => {
      online = true;
      window.dispatchEvent(new Event("online"));
    });
    await act(() => vi.advanceTimersByTimeAsync(5));
  };

  it("preserves queued data offline and synchronizes once after reconnecting, even during polling", async () => {
    let complete!: (result: SyncOfflineResult) => void;
    mocks.sync.mockImplementation(() => new Promise<SyncOfflineResult>((resolve) => { complete = resolve; }));
    await mount();
    expect(container.textContent).toContain("sin señal");
    expect(container.textContent).toContain("(1 pendiente)");
    expect(mocks.sync).not.toHaveBeenCalled();
    await reconnect();
    expect(mocks.sync).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(mocks.sync).toHaveBeenCalledTimes(1);
    mocks.events.mockResolvedValue([]);
    await act(() => complete({ success: true, syncedEventIds: ["event-1"], scoreSynced: false }));
    expect(mocks.markEvent).toHaveBeenCalledWith("event-1");
    expect(container.textContent).toContain("Datos sincronizados con el servidor");
  });

  it("keeps failed data pending without immediately retrying in a render loop", async () => {
    mocks.sync.mockResolvedValue({ success: false, syncedEventIds: [], scoreSynced: false, error: "Sin conexión" });
    await mount();
    await reconnect();
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(mocks.sync).toHaveBeenCalledTimes(1);
    expect(mocks.markEvent).not.toHaveBeenCalled();
    expect(container.querySelector("button")?.textContent).toContain("Sincronizar");
  });

  it("muestra el error junto con los cambios que siguen pendientes", async () => {
    mocks.sync.mockResolvedValue({
      success: false, syncedEventIds: [], scoreSynced: false,
      error: "No tienes permisos para sincronizar este partido.",
    });
    await mount();
    await reconnect();
    const alert = () => container.querySelector("[role=alert]")?.textContent;
    expect(alert()).toContain("No se pudo sincronizar. No tienes permisos para sincronizar este partido.");
    expect(alert()).toContain("1 cambio sigue pendiente de subir.");
    await act(() => vi.advanceTimersByTimeAsync(5005));
    expect(alert()).toContain("No se pudo sincronizar");
  });

  it("no da por sincronizado lo que el servidor no guardó", async () => {
    mocks.sync.mockResolvedValue({ success: true, syncedEventIds: [], scoreSynced: false });
    await mount();
    await reconnect();
    expect(container.textContent).toContain("Algunos cambios no se pudieron subir.");
    expect(container.textContent).toContain("1 cambio sigue pendiente de subir.");
    expect(container.textContent).not.toContain("Datos sincronizados");
  });

  it("no enseña el mensaje técnico cuando la petición falla", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.sync.mockRejectedValue(new TypeError("Failed to fetch"));
    await mount();
    await reconnect();
    expect(container.textContent).toContain("No se pudo conectar con el servidor.");
    expect(container.textContent).not.toContain("Failed to fetch");
  });
});
