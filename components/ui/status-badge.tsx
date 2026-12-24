import * as React from "react";
import { cn } from "@/lib/utils";

export type StatusBadgeVariant =
  | "success"
  | "warning"
  | "danger"
  | "neutral"
  | "info";

export type StatusBadgeTone = "default" | "inverse";

const variantStyles: Record<StatusBadgeVariant, string> = {
  success: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-800",
  neutral: "bg-gray-100 text-gray-700",
  info: "bg-blue-100 text-blue-800",
};

// Superficie pública: todas comparten la superficie elevada; el significado
// lo lleva el color del texto (todos >= 4.5:1 sobre pub-raised).
const inverseVariantStyles: Record<StatusBadgeVariant, string> = {
  success: "text-pub-accent",
  warning: "text-pub-warn",
  danger: "text-pub-bad",
  neutral: "text-pub-soft",
  info: "text-pub-ink",
};

export interface StatusBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: StatusBadgeVariant;
  /**
   * `default`: etiqueta clara del dashboard (sin cambios).
   * `inverse`: etiqueta plana sobre superficies oscuras públicas.
   */
  tone?: StatusBadgeTone;
}

export function StatusBadge({
  className,
  variant = "neutral",
  tone = "default",
  ...props
}: StatusBadgeProps) {
  if (tone === "inverse") {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-md border border-pub-line bg-pub-raised px-2 py-0.5 text-xs font-medium",
          inverseVariantStyles[variant],
          className
        )}
        {...props}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-xs font-medium",
        variantStyles[variant],
        className
      )}
      {...props}
    />
  );
}
