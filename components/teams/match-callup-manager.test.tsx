// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatchCallupManager } from "./match-callup-manager";

describe("convocatoria por WhatsApp", () => {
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

  it("incluye el dorsal 0 y omite el que no existe", async () => {
    const writeText = vi.fn();
    Object.assign(navigator, { clipboard: { writeText } });
    await act(async () =>
      root.render(
        <MatchCallupManager
          teamName="Galaxi"
          upcomingMatches={[
            { id: "m1", opponentName: "Halcones", roundName: "Jornada 1", scheduledAt: "2026-08-01T17:00:00Z", isHome: true },
          ]}
          rosterPlayers={[
            { id: "p1", full_name: "Beto Ramos", preferred_number: 0 },
            { id: "p2", full_name: "Ana Cruz", preferred_number: null },
          ]}
        />
      )
    );
    const button = [...container.querySelectorAll("button")].find((b) => b.textContent?.includes("WhatsApp"));
    await act(async () => {
      button?.click();
    });
    const text = String(writeText.mock.calls[0][0]);
    expect(text).toContain("Beto Ramos (#0)");
    expect(text).toContain("Ana Cruz");
    expect(text).not.toContain("Ana Cruz (#");
  });
});
