import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

type BrandIconProps = {
  /**
   * `default`: marca con sombra y aro verdes del dashboard (sin cambios).
   * `flat`: misma imagen, sin sombra de color; aro de línea neutra.
   */
  variant?: "default" | "flat";
  /** Oculta el nombre a lectores de pantalla cuando el texto va al lado. */
  decorative?: boolean;
};

export function BrandIcon({ variant = "default", decorative = false }: BrandIconProps) {
  return (
    <span
      className={cn(
        "inline-flex h-9 w-9 shrink-0 overflow-hidden bg-[#022c22]",
        variant === "flat"
          ? "rounded-[10px] ring-1 ring-pub-line"
          : "rounded-xl shadow-md shadow-emerald-950/60 ring-1 ring-emerald-500/25"
      )}
    >
      <Image
        src="/icons/icon-192.png"
        alt={decorative ? "" : "FutPro Manager"}
        width={36}
        height={36}
        className="h-full w-full object-cover"
      />
    </span>
  );
}

/**
 * Logo + nombre de marca de las pantallas públicas. Es el mismo bloque en el
 * encabezado y en el pie, para que la marca se vea igual en los dos.
 */
export function BrandLockup({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="FutPro Manager, ir al inicio"
      className={cn(
        "pub-focus inline-flex min-h-11 items-center gap-3 rounded-lg",
        className
      )}
    >
      <BrandIcon variant="flat" decorative />
      <span className="font-display text-lg font-semibold text-pub-ink">
        FutPro Manager
      </span>
    </Link>
  );
}
