import * as React from "react";
import { cn } from "@/lib/utils";

export type EmptyStateTone = "default" | "inverse";

export interface EmptyStateProps {
  title: string;
  description: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  /**
   * `default`: tarjeta clara del dashboard (sin cambios).
   * `inverse`: superficie oscura de las pantallas públicas (tokens `pub-*`).
   */
  tone?: EmptyStateTone;
}

export function EmptyState({
  title,
  description,
  action,
  className,
  tone = "default",
}: EmptyStateProps) {
  if (tone === "inverse") {
    return (
      <div
        className={cn(
          "rounded-2xl border border-pub-line bg-pub-card p-5 sm:p-6",
          className
        )}
      >
        <h3 className="font-display text-lg font-medium text-pub-ink">{title}</h3>
        <div className="mt-2 text-sm leading-6 text-pub-soft">{description}</div>
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
    );
  }

  return (
    <div className={cn("rounded-xl border border-gray-200 bg-white p-5", className)}>
      <h3 className="text-base font-semibold tracking-tight text-gray-900">{title}</h3>
      <div className="mt-2 text-sm text-gray-600">{description}</div>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
