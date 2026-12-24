"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  delay?: number;
}

type RevealState = "visible" | "waiting";

/**
 * Entrada suave de una sección. El contenido nace visible (sin JS, en el HTML
 * del servidor y antes de hidratar). Solo al montar, si la sección está por
 * debajo de la pantalla y no se pidió reducir el movimiento, se oculta un
 * instante y se muestra al llegar a la vista.
 */
export function Reveal({ delay = 0, className, children, ...props }: RevealProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [state, setState] = React.useState<RevealState>("visible");

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    const frame = requestAnimationFrame(() => setState("waiting"));
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("visible");
          obs.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      obs.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        "transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
        state === "visible" ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
