import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type PublicButtonVariant = "primary" | "secondary" | "ghost";
export type PublicButtonSize = "sm" | "md" | "lg";

const base =
  "pub-focus inline-flex items-center justify-center gap-2 rounded-lg border font-medium transition-colors duration-150 touch-manipulation disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

const variantStyles: Record<PublicButtonVariant, string> = {
  primary:
    "border-transparent bg-pub-accent-strong text-pub-on-accent hover:bg-pub-accent-strong-hover",
  secondary:
    "border-pub-line-strong bg-pub-raised text-pub-ink hover:border-pub-muted",
  ghost: "border-transparent bg-transparent text-pub-soft hover:bg-pub-line hover:text-pub-ink",
};

// 44px de alto en móvil; sm y md bajan en escritorio, lg se queda en 48px.
const sizeStyles: Record<PublicButtonSize, string> = {
  sm: "min-h-11 px-3 text-sm sm:min-h-9",
  md: "min-h-11 px-4 text-sm sm:min-h-10",
  lg: "min-h-12 px-5 text-base",
};

/** Clases del botón para aplicarlas a otro elemento (p. ej. un <label>). */
export function publicButtonClass({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: PublicButtonVariant;
  size?: PublicButtonSize;
  className?: string;
} = {}) {
  return cn(base, variantStyles[variant], sizeStyles[size], className);
}

type CommonProps = {
  variant?: PublicButtonVariant;
  size?: PublicButtonSize;
};

type PublicButtonAsButton = CommonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
    href?: undefined;
    className?: string;
  };

type PublicButtonAsLink = CommonProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className"> & {
    href: string;
    className?: string;
  };

export type PublicButtonProps = PublicButtonAsButton | PublicButtonAsLink;

const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

/**
 * Botón plano de las pantallas públicas. Con `href` renderiza un enlace
 * (next/link para rutas internas, <a> para http(s), mailto: o tel:);
 * sin `href`, un <button type="button"> por defecto.
 *
 * Ejemplo:
 *   <PublicButton href="/explorar">Explorar ligas</PublicButton>
 *   <PublicButton variant="secondary" size="sm" onClick={copiar}>Copiar</PublicButton>
 */
export function PublicButton(props: PublicButtonProps) {
  if (props.href !== undefined) {
    const { variant, size, className, href, ...rest } = props;
    const classes = publicButtonClass({ variant, size, className });

    if (EXTERNAL.test(href)) {
      const external = /^https?:|^\/\//i.test(href);
      return (
        <a
          href={href}
          className={classes}
          {...(external && rest.target === "_blank"
            ? { rel: rest.rel ?? "noopener noreferrer" }
            : {})}
          {...rest}
        />
      );
    }

    return <Link href={href} className={classes} {...rest} />;
  }

  const { variant, size, className, type = "button", ...rest } = props;
  return (
    <button
      type={type}
      className={publicButtonClass({ variant, size, className })}
      {...rest}
    />
  );
}
