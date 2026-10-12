// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { useStoredJson } from "./use-stored-json";

const fallback: string[] = [];
const changeEvent = "test_storage_changed";
function Probe({ storageKey = "teams" }: { storageKey?: string }) {
  const { value, hydrated } = useStoredJson(storageKey, fallback, changeEvent);
  return <output data-hydrated={String(hydrated)}>{JSON.stringify(value)}</output>;
}

describe("useStoredJson", () => {
  let container: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    localStorage.clear();
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });
  afterEach(async () => {
    await act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it("uses an empty server snapshot and loads persisted values on the client", async () => {
    localStorage.setItem("teams", JSON.stringify(["Águilas"]));
    expect(renderToString(<Probe />)).toContain('data-hydrated="false"');
    await act(() => root.render(<Probe />));
    expect(container.textContent).toBe('["Águilas"]');
    expect(container.querySelector("output")?.dataset.hydrated).toBe("true");
  });

  it("updates on same-tab events and other-tab storage changes", async () => {
    await act(() => root.render(<Probe />));
    await act(() => {
      localStorage.setItem("teams", JSON.stringify(["Lobos"]));
      window.dispatchEvent(new Event(changeEvent));
    });
    expect(container.textContent).toBe('["Lobos"]');
    await act(() => {
      localStorage.setItem("teams", JSON.stringify(["Halcones"]));
      window.dispatchEvent(new StorageEvent("storage", { key: "teams" }));
    });
    expect(container.textContent).toBe('["Halcones"]');
    await act(() => {
      localStorage.clear();
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    expect(container.textContent).toBe("[]");
  });

  it("loads the correct league when the storage key changes", async () => {
    localStorage.setItem("league-a", '["A"]');
    localStorage.setItem("league-b", '["B"]');
    await act(() => root.render(<Probe storageKey="league-a" />));
    expect(container.textContent).toBe('["A"]');
    await act(() => root.render(<Probe storageKey="league-b" />));
    expect(container.textContent).toBe('["B"]');
  });

  it.each(["invalid JSON", "null", "42", "{}"])("falls back for malformed or incompatible storage: %s", async (value) => {
    localStorage.setItem("teams", value);
    await act(() => root.render(<Probe />));
    expect(container.textContent).toBe("[]");
  });

  it("remains usable when storage access is denied", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    await act(() => root.render(<Probe />));
    expect(container.textContent).toBe("[]");
    expect(container.querySelector("output")?.dataset.hydrated).toBe("true");
  });
});
