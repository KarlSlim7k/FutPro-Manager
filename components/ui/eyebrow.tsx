import * as React from "react";
import { cn } from "@/lib/utils";

type EyebrowElement = "p" | "span" | "div";
type EyebrowTone = "default" | "brand" | "inverse";

// `default` y `brand` son los rótulos del dashboard; `inverse`, el de las
// pantallas públicas (color soft, nunca verde). Los tres van en frase normal:
// sin mayúsculas ni tracking.
const toneStyles: Record<EyebrowTone, string> = {
  default: "text-xs font-medium text-gray-600",
  brand: "text-xs font-medium text-emerald-700",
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
