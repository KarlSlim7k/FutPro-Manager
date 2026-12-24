// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DisciplineTable } from "./discipline-table";

const toggle = vi.hoisted(() => vi.fn());
vi.mock("@/app/dashboard/leagues/[slug]/seasons/[seasonSlug]/discipline/actions", () => ({
  togglePlayerSuspensionAction: toggle,
}));

const record = {
  playerId: "p1",
  playerName: "Beto Ramos",
  teamId: "t1",
  teamName: "Galaxi",
  jerseyNumber: 0,
  yellowCardsTotal: 0,
  redCardsTotal: 0,
  activeYellowCycle: 0,
  isSuspended: false,
  matchesToServe: 0,
  matchesServed: 0,
};

describe("tabla de disciplina", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  async function suspend() {
    await act(async () =>
      root.render(
        <DisciplineTable leagueSlug="liga" seasonSlug="t1" initialRecords={[record]} canManage />
      )
    );
    const button = container.querySelector<HTMLButtonElement>('button[aria-label="Suspender a Beto Ramos"]');
    await act(async () => {
      button?.click();
    });
  }

  const alerts = () => [...container.querySelectorAll('[role="alert"]')].map((node) => node.textContent);

  it("avisa cuando la acción responde con error y no cambia el estado", async () => {
    toggle.mockResolvedValue({ success: false, error: "No tienes permisos disciplinarios en esta liga." });
    await suspend();
    expect(alerts()).toContain(
      "No se pudo suspender a Beto Ramos. No tienes permisos disciplinarios en esta liga."
    );
    expect(container.textContent).toContain("Habilitado");
    expect(container.querySelector('button[aria-label="Suspender a Beto Ramos"]:disabled')).toBeNull();
  });

  it("avisa cuando la acción falla sin respuesta", async () => {
    toggle.mockRejectedValue(new Error("network"));
    await suspend();
    expect(alerts()).toContain(
      "No se pudo suspender a Beto Ramos. Revisa tu conexión e inténtalo de nuevo."
    );
    expect(container.textContent).toContain("Habilitado");
  });

  it("sin error cambia el estado y no muestra aviso", async () => {
    toggle.mockResolvedValue({ success: true, newStatus: "suspended" });
    await suspend();
    expect(alerts()).toEqual([]);
    expect(container.textContent).toContain("Suspendido");
  });

  it("pinta el dorsal 0 con su signo", async () => {
    await act(async () =>
      root.render(
        <DisciplineTable leagueSlug="liga" seasonSlug="t1" initialRecords={[record]} canManage={false} />
      )
    );
    expect(container.textContent).toContain("#0");
  });
});
