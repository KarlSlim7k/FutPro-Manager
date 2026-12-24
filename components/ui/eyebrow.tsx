import * as React from "react";
import { cn } from "@/lib/utils";

type EyebrowElement = "p" | "span" | "div";
type EyebrowTone = "default" | "brand" | "inverse";

// `default` y `brand` conservan el rótulo en mayúsculas del dashboard.
// `inverse` es el rótulo de las pantallas públicas: sin mayúsculas ni
// tracking, en color soft (nunca verde).
const toneStyles: Record<EyebrowTone, string> = {
  default: "text-xs font-semibold uppercase tracking-wide text-gray-500",
  brand: "text-xs font-semibold uppercase tracking-wide text-emerald-700",
  inverse: "text-sm font-medium normal-case tracking-normal text-pub-soft",
};

export interface EyebrowProps extends React.HTMLAttributes<HTMLElement> {
  as?: EyebrowElement;
  tone?: EyebrowTone;
}

export function Eyebrow({
  as = "p",
  tone = "default",
  className,
  ...props
}: EyebrowProps) {
  const Component = as;

  return (
    <Component className={cn(toneStyles[tone], className)} {...props} />
  );
}
