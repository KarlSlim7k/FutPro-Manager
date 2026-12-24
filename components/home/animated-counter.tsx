interface AnimatedCounterProps {
  value: number;
  className?: string;
}

/**
 * Cifra directa: el número final ya viene en el HTML, así que se ve sin
 * JavaScript y sin contar desde 0. (Conserva el nombre por las páginas que
 * ya lo importan.)
 */
export function AnimatedCounter({ value, className }: AnimatedCounterProps) {
  return (
    <span className={className ? `tabular-nums ${className}` : "tabular-nums"}>
      {value.toLocaleString("es-MX")}
    </span>
  );
}
