"use client";

import * as React from "react";
import { Menu, X } from "lucide-react";
import { PublicButton, publicButtonClass } from "@/components/public/public-button";

type PublicShellMenuProps = {
  navLinks?: { label: string; href: string }[];
  action?: React.ReactNode;
};

/**
 * Menú del encabezado "brand" en pantallas angostas (se oculta desde `lg`).
 * Es un disclosure: el botón lleva `aria-expanded` y `aria-controls`, Escape
 * lo cierra y devuelve el foco al botón, y al abrirlo el foco pasa al primer
 * enlace. Al elegir un enlace se cierra.
 */
export function PublicShellMenu({ navLinks = [], action }: PublicShellMenuProps) {
  const [open, setOpen] = React.useState(false);
  const panelId = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;

    panelRef.current
      ?.querySelector<HTMLElement>("a[href], button:not([disabled])")
      ?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        onClick={() => setOpen((value) => !value)}
        className={publicButtonClass({
          variant: "ghost",
          size: "sm",
          className: "w-11 px-0",
        })}
      >
        {open ? (
          <X className="h-5 w-5" strokeWidth={1.5} aria-hidden />
        ) : (
          <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden />
        )}
      </button>

      <div
        ref={panelRef}
        id={panelId}
        hidden={!open}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className="absolute inset-x-0 top-full border-b border-pub-line bg-pub-deep px-4 pb-4 pt-2 sm:px-6"
      >
        {navLinks.length > 0 ? (
          <nav aria-label="Principal" className="flex flex-col">
            {navLinks.map((link) => (
              <PublicButton
                key={link.href}
                href={link.href}
                variant="ghost"
                className="w-full justify-start"
              >
                {link.label}
              </PublicButton>
            ))}
          </nav>
        ) : null}
        {action ? (
          <div className="mt-2 flex flex-col gap-2 border-t border-pub-line pt-3 [&>*]:w-full">
            {action}
          </div>
        ) : null}
      </div>
    </div>
  );
}
