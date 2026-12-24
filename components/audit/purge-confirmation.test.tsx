// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GlobalAuditRetention } from "./global-audit-retention";
import { ContactRetention } from "@/components/contact/contact-retention";

const mocks = vi.hoisted(() => ({ purgeAudit: vi.fn(), purgeContact: vi.fn() }));
vi.mock("@/app/dashboard/audit/actions", () => ({
  purgeGlobalAuditLogsAction: mocks.purgeAudit,
}));
vi.mock("@/app/dashboard/contact-messages/actions", () => ({
  purgeContactMessagesAction: mocks.purgeContact,
}));

const auditStats = {
  total: 1000,
  olderThan90: 300,
  olderThan180: 200,
  olderThan365: 100,
  oldestLogAt: null,
};

describe("confirmación al purgar", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    mocks.purgeAudit.mockResolvedValue({ success: true, message: "ok" });
    mocks.purgeContact.mockResolvedValue({ success: true, message: "ok" });
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  async function clickSubmit() {
    const button = container.querySelector<HTMLButtonElement>("button[type=submit]");
    await act(async () => {
      button?.click();
    });
  }

  it("auditoría: cancelar no envía nada", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await act(async () => root.render(<GlobalAuditRetention stats={auditStats} />));
    await clickSubmit();
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(mocks.purgeAudit).not.toHaveBeenCalled();
  });

  it("auditoría: aceptar envía el plazo elegido y el aviso no promete un número exacto", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    await act(async () => root.render(<GlobalAuditRetention stats={auditStats} />));
    await clickSubmit();
    const message = String(confirm.mock.calls[0][0]);
    expect(message).toContain("365 días");
    expect(message).toContain("hasta 100");
    expect(message).toContain("no se puede deshacer");
    expect(message).toContain("auditada");
    expect(mocks.purgeAudit).toHaveBeenCalledTimes(1);
    expect((mocks.purgeAudit.mock.calls[0][1] as FormData).get("days")).toBe("365");
  });

  it("contacto: cancelar no envía nada y aceptar sí", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await act(async () => root.render(<ContactRetention stats={{ total: 12, last30Days: 3 }} />));
    await clickSubmit();
    expect(mocks.purgeContact).not.toHaveBeenCalled();
    expect(String(confirm.mock.calls[0][0])).toContain("no se sabe cuántos");

    confirm.mockReturnValue(true);
    await clickSubmit();
    expect(mocks.purgeContact).toHaveBeenCalledTimes(1);
  });
});
