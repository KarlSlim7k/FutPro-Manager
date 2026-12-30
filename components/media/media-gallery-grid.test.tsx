// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MediaUpload } from "@/types/database";
import { MediaGalleryGrid } from "./media-gallery-grid";
import { answerConfirm } from "@/components/ui/dialog-test-utils";

const remove = vi.hoisted(() => vi.fn());
vi.mock("@/app/dashboard/leagues/[slug]/media/actions", () => ({
  deleteMediaUploadAction: remove,
}));

const upload = {
  id: "m1",
  path: "leagues/l1/gallery/foto.png",
  entity_type: "league_gallery",
  size_bytes: 10,
  created_at: "2026-01-01T12:00:00Z",
} as MediaUpload;

describe("aviso al eliminar en la galería", () => {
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

  async function deleteFirst() {
    await act(async () =>
      root.render(<MediaGalleryGrid leagueSlug="liga" uploads={[upload]} canManage />)
    );
    const button = [...container.querySelectorAll("button")].find((b) => b.textContent === "Eliminar");
    await act(async () => {
      button?.click();
    });
    expect(remove).not.toHaveBeenCalled();
    await answerConfirm(true);
  }

  it("un fallo se muestra en rojo como alerta", async () => {
    remove.mockResolvedValue({ success: false, message: "No se pudo eliminar el registro multimedia." });
    await deleteFirst();
    const alert = container.querySelector('[role="alert"]');
    expect(alert?.textContent).toBe("No se pudo eliminar el registro multimedia.");
    expect(alert?.className).toContain("text-red-800");
  });

  it("un éxito se muestra en verde", async () => {
    remove.mockResolvedValue({ success: true, message: "Archivo eliminado correctamente." });
    await deleteFirst();
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.querySelector('[role="status"]')?.className).toContain("text-emerald-800");
  });
});
