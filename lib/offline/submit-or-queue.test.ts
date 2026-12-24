import { afterEach, describe, expect, it, vi } from "vitest";
import { redirect } from "next/navigation";
import { submitOrQueue } from "./submit-or-queue";

const online = (value: boolean) => vi.stubGlobal("navigator", { onLine: value });

describe("submitOrQueue", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sin señal guarda sin intentar enviar", async () => {
    online(false);
    const submit = vi.fn();
    const queue = vi.fn(async () => {});
    expect(await submitOrQueue({ submit, queue })).toBeNull();
    expect(submit).not.toHaveBeenCalled();
    expect(queue).toHaveBeenCalledOnce();
  });

  it("guarda si la señal se corta durante el envío", async () => {
    online(true);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const queue = vi.fn(async () => {});
    const submit = async () => { throw new TypeError("Failed to fetch"); };
    expect(await submitOrQueue({ submit, queue })).toBeNull();
    expect(queue).toHaveBeenCalledOnce();
  });

  it("no confunde la redirección tras guardar con un fallo", async () => {
    online(true);
    const queue = vi.fn(async () => {});
    await expect(submitOrQueue({ submit: async () => redirect("/x"), queue })).rejects.toThrow("NEXT_REDIRECT");
    expect(queue).not.toHaveBeenCalled();
  });

  it("avisa si el dispositivo no pudo guardar", async () => {
    online(false);
    const queue = async () => { throw new Error("sin IndexedDB"); };
    await expect(submitOrQueue({ submit: vi.fn(), queue })).rejects.toThrow("sin IndexedDB");
  });
});
