// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MediaCleanupForm } from "./media-cleanup-form";

const cleanup = vi.hoisted(() => vi.fn());
vi.mock("@/app/dashboard/leagues/[slug]/media/actions", () => ({
  cleanupOrphanMediaAction: cleanup,
}));

describe("confirmación al borrar archivos sin usar", () => {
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

  async function clickDelete() {
    await act(async () => root.render(<MediaCleanupForm leagueSlug="liga" />));
    await act(async () => {
      container.querySelector<HTMLButtonElement>("button[type=submit]")?.click();
    });
  }

  it("cancelar no envía nada", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await clickDelete();
    expect(String(confirm.mock.calls[0][0])).toContain("de forma permanente");
    expect(cleanup).not.toHaveBeenCalled();
  });

  it("aceptar ejecuta el borrado", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    cleanup.mockResolvedValue({ success: true, message: "Archivos sin usar borrados: 1." });
    await clickDelete();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });
});
