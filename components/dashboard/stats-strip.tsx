import Link from "next/link";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface StatItem {
  label: string;
  /** `null` = no se pudo cargar (distinto de 0). */
  value: number | null;
  context?: string;
  href?: string;
}

export function StatsStrip({ items }: { items: StatItem[] }) {
  return (
    <Card className="overflow-hidden p-0 sm:p-0">
      {/* El fondo gris asoma 1px entre celdas y hace de divisor. 4 cifras: 2 y 4
          columnas; 6 cifras: 2, 3 y 6. Así ninguna fila queda incompleta. */}
      <ul
        className={cn(
          "grid grid-cols-2 gap-px bg-gray-200",
          items.length > 4 ? "sm:grid-cols-3 xl:grid-cols-6" : "xl:grid-cols-4"
        )}
      >
        {items.map((item) => {
          const context = item.value === null ? "No se pudo cargar" : item.context;
          const content = (
            <>
              <span className="block text-xs font-medium text-gray-600">{item.label}</span>
              <span className="mt-1 block font-display text-2xl font-semibold tabular-nums text-gray-900">
                {item.value === null ? "—" : item.value.toLocaleString("es-MX")}
              </span>
              {context ? <span className="block text-xs text-gray-600">{context}</span> : null}
            </>
          );
          return (
            <li key={item.label} className="min-w-0 bg-white">
              {item.href ? (
                <Link
                  href={item.href}
                  className="block h-full p-4 transition-colors duration-150 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-700"
                >
                  {content}
                </Link>
              ) : (
                <div className="p-4">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
