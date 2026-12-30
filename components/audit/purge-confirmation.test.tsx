// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GlobalAuditRetention } from "./global-audit-retention";
import { ContactRetention } from "@/components/contact/contact-retention";
import { AuditRetentionForm } from "./audit-retention-form";
import { answerConfirm, pressKey } from "@/components/ui/dialog-test-utils";

const mocks = vi.hoisted(() => ({
  purgeAudit: vi.fn(),
  purgeContact: vi.fn(),
  purgeLeague: vi.fn(),
}));
vi.mock("@/app/dashboard/audit/actions", () => ({
  purgeGlobalAuditLogsAction: mocks.purgeAudit,
}));
vi.mock("@/app/dashboard/contact-messages/actions", () => ({
  purgeContactMessagesAction: mocks.purgeContact,
}));
vi.mock("@/app/dashboard/leagues/[slug]/audit/actions", () => ({
  purgeAuditLogsAction: mocks.purgeLeague,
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
    await act(async () => root.render(<GlobalAuditRetention stats={auditStats} />));
    await clickSubmit();
    await answerConfirm(false);
    expect(mocks.purgeAudit).not.toHaveBeenCalled();
  });

  it("auditoría: Escape no envía nada", async () => {
    await act(async () => root.render(<GlobalAuditRetention stats={auditStats} />));
    await clickSubmit();
    await pressKey("Escape");
    expect(document.querySelector("dialog")).toBeNull();
    expect(mocks.purgeAudit).not.toHaveBeenCalled();
  });

  it("auditoría: aceptar envía el plazo elegido y el aviso no promete un número exacto", async () => {
    await act(async () => root.render(<GlobalAuditRetention stats={auditStats} />));
    await clickSubmit();
    const message = await answerConfirm(true);
    expect(message).toContain("365 días");
    expect(message).toContain("hasta 100");
    expect(message).toContain("no se puede deshacer");
    expect(message).toContain("auditada");
    expect(mocks.purgeAudit).toHaveBeenCalledTimes(1);
    expect((mocks.purgeAudit.mock.calls[0][1] as FormData).get("days")).toBe("365");
  });

  it("contacto: cancelar no envía nada y aceptar sí", async () => {
    await act(async () => root.render(<ContactRetention stats={{ total: 12, last30Days: 3 }} />));
    await clickSubmit();
    expect(await answerConfirm(false)).toContain("no se sabe cuántos");
    expect(mocks.purgeContact).not.toHaveBeenCalled();

    await clickSubmit();
    await answerConfirm(true);
    expect(mocks.purgeContact).toHaveBeenCalledTimes(1);
  });

  function chooseDays(days: string) {
    const select = container.querySelector<HTMLSelectElement>("select[name=days]");
    if (select) select.value = days;
  }

  it("auditoría de liga: cancelar no envía nada", async () => {
    await act(async () => root.render(<AuditRetentionForm leagueSlug="liga-uno" />));
    await clickSubmit();
    await answerConfirm(false);
    expect(mocks.purgeLeague).not.toHaveBeenCalled();
  });

  it("auditoría de liga: aceptar envía los días elegidos y el aviso dice qué se borra", async () => {
    mocks.purgeLeague.mockResolvedValue({ success: true, message: "ok" });
    await act(async () => root.render(<AuditRetentionForm leagueSlug="liga-uno" />));
    chooseDays("90");
    await clickSubmit();
    const message = await answerConfirm(true);
    expect(message).toContain("registros de auditoría de esta liga");
    expect(message).toContain("90 días");
    expect(message).toContain("no se puede deshacer");
    expect(mocks.purgeLeague).toHaveBeenCalledTimes(1);
    expect(mocks.purgeLeague.mock.calls[0][0]).toBe("liga-uno");
    expect((mocks.purgeLeague.mock.calls[0][2] as FormData).get("days")).toBe("90");
  });

  it("auditoría de liga: mientras borra el botón dice Borrando y queda deshabilitado", async () => {
    let finish: (value: unknown) => void = () => {};
    mocks.purgeLeague.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await act(async () => root.render(<AuditRetentionForm leagueSlug="liga-uno" />));
    await clickSubmit();
    await answerConfirm(true);
    const button = container.querySelector<HTMLButtonElement>("button[type=submit]");
    expect(button?.textContent).toBe("Borrando…");
    expect(button?.disabled).toBe(true);
    await act(async () => finish({ success: true, message: "ok" }));
    expect(button?.textContent).toBe("Borrar registros antiguos");
  });
});
