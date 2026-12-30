// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OfflineStatusBanner } from "./offline-status-banner";
import { answerConfirm, confirmDialog, pressKey } from "@/components/ui/dialog-test-utils";

const mocks = vi.hoisted(() => ({
  queue: vi.fn(), remove: vi.fn(), sync: vi.fn(), refresh: vi.fn(), notify: () => {},
}));
vi.mock("@/lib/offline/offline-queue", () => ({
  getQueue: mocks.queue,
  removeFromQueue: mocks.remove,
  subscribeToQueue: (notify: () => void) => { mocks.notify = notify; return () => {}; },
}));
vi.mock("@/lib/offline/sync-queue", () => ({ syncQueue: mocks.sync }));
vi.mock("@/app/dashboard/leagues/[slug]/matches/[matchId]/offline/actions", () => ({
  syncOfflineMatchDataAction: vi.fn(),
}));
const router = { refresh: mocks.refresh };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const goal = { key: "e1", version: "v1", summary: "Gol, min. 5, Ana", matchLabel: "A vs B", rejection: null };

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
    mocks.queue.mockResolvedValue([goal]);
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
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const mount = async () => {
    await act(() => root.render(<OfflineStatusBanner userId="u" />));
    await wait(5);
  };
  const reconnect = async () => {
    await act(() => {
      online = true;
      window.dispatchEvent(new Event("online"));
    });
    await wait(5);
  };

  it("no se muestra con señal y sin nada pendiente", async () => {
    online = true;
    mocks.queue.mockResolvedValue([]);
    await mount();
    expect(container.innerHTML).toBe("");
    expect(mocks.sync).not.toHaveBeenCalled();
  });

  it("sin señal dice qué está guardado; al volver lo sube y actualiza la página", async () => {
    await mount();
    expect(container.textContent).toContain("1 cambio guardado en este dispositivo");
    expect(container.textContent).toContain("Gol, min. 5, Ana");
    expect(mocks.sync).not.toHaveBeenCalled();
    mocks.sync.mockImplementation(async () => {
      mocks.queue.mockResolvedValue([]);
      return { saved: 1, error: null };
    });
    await reconnect();
    expect(mocks.sync).toHaveBeenCalledTimes(1);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("1 cambio subido.");
    await wait(5000);
    expect(container.innerHTML).toBe("");
  });

  it("tras un fallo espera cada vez más antes de reintentar", async () => {
    mocks.sync.mockResolvedValue({ saved: 0, error: "El servidor no pudo guardar algunos cambios." });
    await mount();
    await reconnect();
    expect(container.querySelector("[role=alert]")?.textContent).toContain("no pudo guardar");
    expect(container.textContent).toContain("1 cambio pendiente de subir.");
    await wait(14_000);
    expect(mocks.sync).toHaveBeenCalledTimes(1);
    await wait(1_500);
    expect(mocks.sync).toHaveBeenCalledTimes(2);
    await wait(16_000);
    expect(mocks.sync).toHaveBeenCalledTimes(2);
    await wait(15_000);
    expect(mocks.sync).toHaveBeenCalledTimes(3);
    expect(container.textContent).not.toContain("subido.");
  });

  it("no enseña el mensaje técnico cuando la petición falla", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.sync.mockRejectedValue(new TypeError("Failed to fetch"));
    await mount();
    await reconnect();
    expect(container.textContent).toContain("No se pudo conectar con el servidor.");
    expect(container.textContent).not.toContain("Failed to fetch");
  });

  it("lo rechazado muestra el motivo, no se reenvía solo y se puede descartar", async () => {
    online = true;
    mocks.queue.mockResolvedValue([{ ...goal, rejection: "Jugador suspendido." }]);
    await mount();
    await wait(60_000);
    expect(mocks.sync).not.toHaveBeenCalled();
    expect(container.textContent).toContain("1 cambio no se pudo guardar en el partido.");
    expect(container.textContent).toContain("Jugador suspendido.");
    const button = (label: string) =>
      [...container.querySelectorAll("button")].find((b) => b.textContent?.includes(label))!;
    await act(async () => button("Descartar").click());
    expect(await answerConfirm(false)).toContain("Gol, min. 5, Ana");
    expect(mocks.remove).not.toHaveBeenCalled();
    await act(async () => button("Descartar").click());
    await pressKey("Escape");
    expect(confirmDialog()).toBeNull();
    expect(mocks.remove).not.toHaveBeenCalled();
    await act(async () => button("Descartar").click());
    await answerConfirm(true);
    expect(mocks.remove).toHaveBeenCalledTimes(1);
    mocks.sync.mockResolvedValue({ saved: 0, error: null });
    await act(async () => button("Reintentar").click());
    expect(mocks.sync).toHaveBeenCalledWith(expect.objectContaining({ includeRejected: true }));
    mocks.sync.mockResolvedValue({ saved: 0, error: "Tu sesión terminó." });
    await act(async () => button("Reintentar").click());
    expect(container.textContent).toContain("Tu sesión terminó.");
  });

  it("no sube nada mientras pregunta si descartar, y reanuda al cancelar", async () => {
    await mount();
    const discard = [...container.querySelectorAll("button")].find((b) => b.textContent === "Descartar")!;
    await act(async () => discard.click());
    mocks.sync.mockResolvedValue({ saved: 0, error: null });
    await reconnect();
    expect(mocks.sync).not.toHaveBeenCalled();
    expect(confirmDialog()).not.toBeNull();
    await answerConfirm(false);
    await wait(5);
    expect(mocks.sync).toHaveBeenCalledTimes(1);
  });

  it("sube lo que se captura mientras otro envío está en curso", async () => {
    online = true;
    let finish!: (value: { saved: number; error: null }) => void;
    mocks.sync.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    mocks.sync.mockResolvedValue({ saved: 1, error: null });
    await mount();
    await act(async () => mocks.notify());
    expect(mocks.sync).toHaveBeenCalledTimes(1);
    await act(async () => finish({ saved: 1, error: null }));
    await wait(5);
    expect(mocks.sync).toHaveBeenCalledTimes(2);
  });
});
