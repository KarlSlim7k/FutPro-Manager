// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardMobileNav } from "./mobile-nav";

const location = vi.hoisted(() => ({ pathname: "/dashboard", search: "" }));

vi.mock("next/navigation", () => ({
  usePathname: () => location.pathname,
  useSearchParams: () => new URLSearchParams(location.search),
}));
vi.mock("@/lib/supabase/client", () => ({ createClient: vi.fn() }));

describe("DashboardMobileNav", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    location.pathname = "/dashboard";
    location.search = "";
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(() => root.unmount());
    container.remove();
  });

  const mount = (role: "super_admin" | "referee" = "super_admin") =>
    act(async () => root.render(<DashboardMobileNav role={role} userLabel="a@b.mx" />));
  const button = (label: string) =>
    document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  const dialog = () => document.querySelector<HTMLElement>("[role=dialog]");
  const press = (key: string, shiftKey = false) =>
    act(async () => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true })
      );
    });
  const open = () => act(async () => button("Abrir menú secundario").click());

  it("al abrir enfoca Cerrar, bloquea el scroll y Escape devuelve el foco a Más", async () => {
    await mount();
    await open();
    expect(document.activeElement).toBe(button("Cerrar menú"));
    expect(document.body.style.overflow).toBe("hidden");

    await press("Escape");
    expect(dialog()).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(button("Abrir menú secundario"));
  });

  it("Tab y Shift+Tab dan la vuelta sin salir del diálogo", async () => {
    await mount();
    await open();
    const focusable = dialog()!.querySelectorAll<HTMLElement>("a[href], button");
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    await press("Tab", true);
    expect(document.activeElement).toBe(last);
    await press("Tab");
    expect(document.activeElement).toBe(first);
  });

  it("es un <dialog> modal y un clic en el fondo lo cierra", async () => {
    await mount();
    await open();
    expect(dialog()?.tagName).toBe("DIALOG");
    expect((dialog() as HTMLDialogElement).open).toBe(true);
    await act(async () => dialog()!.querySelector<HTMLElement>("p")!.click());
    expect(dialog()).not.toBeNull();
    await act(async () => dialog()!.click());
    expect(dialog()).toBeNull();
  });

  it("marca una sola opción: en Admin ligas es la del drawer y no Ligas de la barra", async () => {
    location.pathname = "/dashboard/leagues/admin";
    await mount();
    await open();
    const current = Array.from(document.querySelectorAll("[aria-current=page]"));
    expect(current.map((el) => el.getAttribute("href"))).toEqual(["/dashboard/leagues/admin"]);
  });

  it("marca Mis partidos del árbitro cuando la URL trae la query", async () => {
    location.pathname = "/dashboard/matches";
    location.search = "myMatches=1";
    await mount("referee");
    const current = Array.from(document.querySelectorAll("[aria-current=page]"));
    expect(current.map((el) => el.textContent)).toEqual(["Mis partidos"]);
  });
});
