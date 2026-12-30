import { cn } from "@/lib/utils";

export type TeamCrestSize = "sm" | "md" | "lg" | "xl";

const sizePixels: Record<TeamCrestSize, number> = { sm: 24, md: 40, lg: 56, xl: 80 };

const sizeStyles: Record<TeamCrestSize, string> = {
  sm: "h-6 w-6 rounded-lg text-xs",
  md: "h-10 w-10 rounded-lg text-base",
  lg: "h-14 w-14 rounded-xl text-xl",
  xl: "h-16 w-16 rounded-xl text-2xl sm:h-20 sm:w-20 sm:text-3xl",
};

type TeamCrestProps = {
  name: string;
  logoUrl?: string | null;
  size?: TeamCrestSize;
  className?: string;
};

/**
 * Escudo de un equipo para las pantallas públicas. Con logo, lo muestra sobre
 * la superficie elevada; sin logo, usa la inicial del equipo en vez de una
 * imagen genérica clara (que sobre fondo oscuro se ve como un cuadro blanco).
 * Es decorativo: el nombre del equipo siempre va al lado.
 */
export function TeamCrest({ name, logoUrl, size = "md", className }: TeamCrestProps) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? "";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden border border-pub-line bg-pub-raised",
        sizeStyles[size],
        className
      )}
    >
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- logo_url admite cualquier host; next/image exigiría remotePatterns.
        <img
          src={logoUrl}
          alt=""
          width={sizePixels[size]}
          height={sizePixels[size]}
          // El tamaño xl encabeza la ficha del equipo: se ve sin desplazar.
          loading={size === "xl" ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-contain p-1"
        />
      ) : (
        <span className="font-display font-medium leading-none text-pub-soft">{initial}</span>
      )}
    </span>
  );
}
