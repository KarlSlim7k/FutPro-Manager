import * as React from "react";
import { ArrowLeft } from "lucide-react";
import { BrandLockup } from "@/components/ui/brand-icon";
import { PublicButton } from "@/components/public/public-button";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicShellMenu } from "@/components/public/public-shell-menu";
import { cn } from "@/lib/utils";

export type PublicShellNavLink = { label: string; href: string };

export type PublicShellProps = {
  children: React.ReactNode;
  /**
   * Encabezado de la página.
   * - `none` (por defecto): sin encabezado; la página pone el suyo.
   * - `brand`: logo + nombre, `navLinks` opcionales y `headerAction` a la derecha.
   *   En pantallas angostas (menos de `lg`) cabe en una fila: los enlaces y la
   *   acción pasan a un menú desplegable accesible.
   * - `back`: logo + nombre y un enlace "Volver al inicio" a la derecha.
   */
  header?: "none" | "brand" | "back";
  /** Solo con `header="brand"`. */
  navLinks?: PublicShellNavLink[];
  /** Solo con `header="brand"`: contenido a la derecha (p. ej. un PublicButton). */
  headerAction?: React.ReactNode;
  /** Solo con `header="back"`. Por defecto "/" y "Volver al inicio". */
  backHref?: string;
  backLabel?: string;
  /** Muestra el PublicFooter. Por defecto true. */
  footer?: boolean;
  /** Clases del contenedor del contenido (entre encabezado y pie). */
  className?: string;
};

/**
 * Marco común de las pantallas públicas: fondo plano `pub-bg`, encabezado
 * opcional y pie. No usa overflow-hidden en la raíz para no romper `sticky`
 * en las páginas hijas. Las páginas siguen poniendo su propio <main>.
 *
 * Ejemplo:
 *   <PublicShell header="back"><main className="mx-auto max-w-3xl px-4 py-10">…</main></PublicShell>
 */
export function PublicShell({
  children,
  header = "none",
  navLinks,
  headerAction,
  backHref = "/",
  backLabel = "Volver al inicio",
  footer = true,
  className,
}: PublicShellProps) {
  return (
    <div
      data-pub-shell
      className="flex min-h-dvh flex-col bg-pub-bg font-sans text-pub-ink antialiased selection:bg-pub-accent-strong selection:text-pub-on-accent"
    >
      {header !== "none" ? (
        <header
          className={cn(
            "border-b border-pub-line",
            header === "brand" && "relative z-40 bg-pub-bg"
          )}
        >
          <div
            className="mx-auto flex w-full max-w-6xl items-center justify-between gap-x-3 px-4 py-2 sm:gap-x-6 sm:px-6 lg:px-8"
          >
            <BrandLockup />

            {header === "brand" && navLinks && navLinks.length > 0 ? (
              <nav
                aria-label="Principal"
                className="hidden flex-1 gap-1 lg:flex"
              >
                {navLinks.map((link) => (
                  <PublicButton
                    key={link.href}
                    href={link.href}
                    variant="ghost"
                    size="sm"
                    className="shrink-0 whitespace-nowrap"
                  >
                    {link.label}
                  </PublicButton>
                ))}
              </nav>
            ) : null}

            {header === "brand" && headerAction ? (
              <div className="hidden items-center gap-2 lg:flex">{headerAction}</div>
            ) : null}

            {header === "brand" && (headerAction || (navLinks && navLinks.length > 0)) ? (
              <PublicShellMenu navLinks={navLinks} action={headerAction} />
            ) : null}

            {header === "back" ? (
              <PublicButton href={backHref} variant="ghost" size="sm" className="shrink-0 whitespace-nowrap">
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                {backLabel}
              </PublicButton>
            ) : null}
          </div>
        </header>
      ) : null}

      <div className={cn("flex-1", className)}>{children}</div>

      {footer ? <PublicFooter /> : null}
    </div>
  );
}
