// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CookieBanner } from "./cookie-banner";
import { COOKIE_CONSENT_KEY, openCookieSettings } from "./cookie-consent";

describe("CookieBanner", () => {
  let container: HTMLDivElement;
  let root: Root;
  const events: boolean[] = [];
  const onChange = (event: Event) => {
    events.push((event as CustomEvent<{ open: boolean }>).detail.open);
  };

  beforeEach(async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    localStorage.clear();
    events.length = 0;
    window.addEventListener("futpro:cookie-banner-change", onChange);
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () => {
      root.render(<CookieBanner />);
    });
    // The banner decides whether to show itself in a zero-delay timer.
    await act(() => new Promise((resolve) => window.setTimeout(resolve, 10)));
  });
  afterEach(async () => {
    await act(() => root.unmount());
    window.removeEventListener("futpro:cookie-banner-change", onChange);
    container.remove();
  });

  it("shows the short text, the privacy link and a single button", () => {
    expect(container.textContent).toContain(
      "Solo usamos cookies necesarias para tu sesión y la seguridad del sitio."
    );
    expect(container.querySelector('a[href="/privacidad"]')).not.toBeNull();
    const buttons = container.querySelectorAll("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent).toBe("Entendido");
    expect(container.textContent).not.toContain("Aceptar todas");
    expect(events).toEqual([true]);
  });

  it("uses the flat pub tokens so it reads on both the dark public pages and the light dashboard", () => {
    const html = container.innerHTML;
    expect(html).toContain("bg-pub-raised");
    expect(html).toContain("border-pub-line-strong");
    expect(html).not.toMatch(/emerald-|gray-|bg-white/);
    expect(container.querySelector("button")!.className).toContain("min-h-11");
  });

  it("stores a necessary-only consent, closes and notifies on Entendido", async () => {
    await act(() => container.querySelector("button")!.click());
    const stored = JSON.parse(localStorage.getItem(COOKIE_CONSENT_KEY)!);
    expect(stored).toMatchObject({ necessary: true, optional: false });
    expect(typeof stored.decidedAt).toBe("string");
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(events).toEqual([true, false]);
  });

  it("publica su alto mientras está visible, para no tapar la navegación móvil", async () => {
    const root = document.documentElement.style;
    expect(container.querySelector("[data-cookie-banner]")).not.toBeNull();
    expect(root.getPropertyValue("--cookie-banner-h")).toBe("0px"); // jsdom no calcula alturas

    await act(() => container.querySelector("button")!.click());

    expect(root.getPropertyValue("--cookie-banner-h")).toBe("");
  });

  it("reopens from the footer preferences event", async () => {
    await act(() => container.querySelector("button")!.click());
    await act(() => openCookieSettings());
    expect(container.querySelector('[role="dialog"]')).not.toBeNull();
    expect(events).toEqual([true, false, true]);
  });
});
