import { cn } from "@/lib/utils";

/** Tarjeta de árbitro dibujada con CSS. Es decorativa: acompáñala siempre de texto. */
export function CardChip({ color }: { color: "yellow" | "red" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block h-4 w-3 shrink-0 rounded-sm border",
        color === "yellow" ? "border-amber-500 bg-amber-400" : "border-rose-700 bg-rose-600"
      )}
    />
  );
}
