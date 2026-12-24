import { cn } from "@/lib/utils";

type ChalkLineProps = {
  /** Clases extra. El trazo ocupa el ancho del contenedor; ajusta margen aquí. */
  className?: string;
};

/**
 * Línea de cal: trazo horizontal blanco hueso con el borde apenas irregular.
 * Solo para separar secciones principales de una pantalla; no es decoración
 * suelta. Es SVG puro, sin filtros ni animación, y está oculto a lectores.
 *
 * Ejemplo: <ChalkLine className="my-12" />
 */
export function ChalkLine({ className }: ChalkLineProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 800 8"
      preserveAspectRatio="none"
      className={cn("block h-2 w-full text-pub-cal", className)}
    >
      {/* Trazo de cal: relleno con el borde superior e inferior apenas irregulares. */}
      <path
        d="M0 2.5 L18 2.3 L36 2.9 L55 2.2 L73 2.7 L91 2.6 L109 2.2 L127 2.7 L145 2.2 L164 2.6 L182 2.2 L200 2.2 L218 2.6 L236 3.1 L255 2.3 L273 2.4 L291 2.8 L309 3.2 L327 2.8 L345 2.6 L364 3.2 L382 2.2 L400 3.1 L418 2.5 L436 2.3 L455 2.3 L473 2.5 L491 3.0 L509 2.3 L527 2.8 L545 2.9 L564 2.6 L582 2.8 L600 2.2 L618 2.2 L636 2.4 L655 2.9 L673 2.6 L691 2.5 L709 2.8 L727 2.6 L745 2.5 L764 3.0 L782 2.9 L800 2.4 L800 5.2 L782 4.8 L764 5.7 L745 5.2 L727 5.0 L709 4.9 L691 5.6 L673 4.8 L655 4.9 L636 4.9 L618 5.3 L600 4.8 L582 5.5 L564 5.2 L545 5.1 L527 5.7 L509 5.8 L491 5.5 L473 5.5 L455 4.8 L436 5.5 L418 5.3 L400 5.8 L382 5.7 L364 5.3 L345 5.4 L327 5.4 L309 5.5 L291 5.1 L273 5.7 L255 5.4 L236 5.6 L218 5.5 L200 4.8 L182 5.3 L164 4.9 L145 5.6 L127 5.2 L109 4.9 L91 5.8 L73 5.1 L55 5.6 L36 5.7 L18 5.3 L0 5.4 Z"
        fill="currentColor"
        fillOpacity="0.4"
      />
    </svg>
  );
}
