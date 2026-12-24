import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Tabla de clasificación para las pantallas públicas (superficie oscura).
 * Un solo marcado sirve para escritorio y móvil: las columnas marcadas con
 * `mobile: false` se ocultan en pantallas angostas y su dato pasa a otra celda.
 */
export interface PublicRankColumn<T> {
  id: string;
  header: React.ReactNode;
  /** Significado completo de una sigla (PJ, DG...). */
  title?: string;
  /** Los números se alinean a la derecha para que los dígitos queden en columna. */
  align?: "start" | "end" | "center";
  /** Falso: la columna solo aparece desde `sm`. */
  mobile?: boolean;
  /** Columna de dato clave (puntos, goles): superficie elevada y cifra mayor. */
  highlight?: boolean;
  /** Ancho fijo opcional (clase de Tailwind). */
  width?: string;
  cell: (row: T, index: number) => React.ReactNode;
}

interface PublicRankTableProps<T> {
  caption: string;
  rows: T[];
  getKey: (row: T, index: number) => string;
  columns: PublicRankColumn<T>[];
  className?: string;
}

const alignClass = {
  start: "text-left",
  end: "text-right",
  center: "text-center",
} as const;

export function PublicRankTable<T>({
  caption,
  rows,
  getKey,
  columns,
  className,
}: PublicRankTableProps<T>) {
  return (
    <div className={cn("-mx-3 overflow-x-auto", className)}>
      <table className="w-full border-collapse text-sm tabular-nums text-pub-soft">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-pub-line">
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                className={cn(
                  "h-10 px-3 text-xs font-medium",
                  column.highlight ? "text-pub-ink" : "text-pub-muted",
                  alignClass[column.align ?? "start"],
                  column.mobile === false && "hidden sm:table-cell",
                  column.width
                )}
              >
                {column.title ? (
                  <abbr title={column.title} className="no-underline">
                    {column.header}
                  </abbr>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={getKey(row, index)}
              className="border-t border-pub-line transition-colors duration-150 first:border-t-0 hover:bg-pub-line"
            >
              {columns.map((column) => (
                <td
                  key={column.id}
                  className={cn(
                    "h-12 px-3",
                    alignClass[column.align ?? "start"],
                    column.highlight &&
                      "bg-pub-raised/60 font-display text-base font-semibold text-pub-ink",
                    column.mobile === false && "hidden sm:table-cell"
                  )}
                >
                  {column.cell(row, index)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
