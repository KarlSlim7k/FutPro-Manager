import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));

import { LoginForm } from "./login-form";

// Clases del estilo anterior que no deben volver a la presentación.
const BANNED = [
  "bg-gradient",
  "shadow-lg",
  "shadow-inner",
  "transition-all",
  "animate-enter",
  "rounded-full",
  "uppercase",
  "font-bold",
  "text-[11px]",
  "Sparkles",
];

describe("LoginForm (presentación pública)", () => {
  it.each(["login", "register", "forgot_password"] as const)(
    "modo %s no usa clases del estilo anterior",
    (mode) => {
      const html = renderToStaticMarkup(<LoginForm initialMode={mode} />);
      for (const banned of BANNED) expect(html).not.toContain(banned);
      expect(html).toContain("bg-pub-accent-strong");
    }
  );

  it("conserva autocomplete de los campos", () => {
    const login = renderToStaticMarkup(<LoginForm initialMode="login" />);
    expect(login).toContain('autoComplete="email"');
    expect(login).toContain('autoComplete="current-password"');
    const register = renderToStaticMarkup(<LoginForm initialMode="register" />);
    expect(register).toContain('autoComplete="name"');
    expect(register).toContain('autoComplete="new-password"');
  });

  it("el aviso de cuenta suspendida es una alerta ligada a los campos", () => {
    const html = renderToStaticMarkup(<LoginForm suspendedNotice />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("Tu cuenta ha sido suspendida.");
    expect(html).toContain('aria-describedby="auth-error"');
  });

  it("no ofrece acceso con Google", () => {
    for (const mode of ["login", "register"] as const) {
      expect(renderToStaticMarkup(<LoginForm initialMode={mode} />)).not.toContain("Google");
    }
  });

  it("explica los enlaces de correo que no abren sesión", () => {
    const html = renderToStaticMarkup(<LoginForm authError="confirm_other_device" />);
    expect(html).toContain("entra con tu contraseña");
  });

  it("el aviso de sesión cerrada es un estado, no una alerta", () => {
    const html = renderToStaticMarkup(<LoginForm signedOutNotice />);
    expect(html).toContain('role="status"');
    expect(html).toContain("Has cerrado sesión correctamente.");
    expect(html).not.toContain('role="alert"');
  });

  it("la selección de rol expone su estado", () => {
    const html = renderToStaticMarkup(<LoginForm initialMode="register" />);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Organizador");
  });
});
