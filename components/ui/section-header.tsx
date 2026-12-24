import * as React from "react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "@/components/ui/eyebrow";

export interface SectionHeaderProps {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  titleAs?: "h1" | "h2" | "h3";
  className?: string;
  titleClassName?: string;
  descriptionClassName?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  titleAs = "h2",
  className,
  titleClassName,
  descriptionClassName,
}: SectionHeaderProps) {
  const TitleTag = titleAs;
  // Si `titleClassName` fija su propio tamaño, no se añade el de `sm:`:
  // si no, pisaría el tamaño pedido a partir de ese ancho.
  const keepsDefaultSize = cn("text-2xl", titleClassName).split(" ").includes("text-2xl");

  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
        className
      )}
    >
      <div>
        {eyebrow ? (
          typeof eyebrow === "string" ? (
            <Eyebrow>{eyebrow}</Eyebrow>
          ) : (
            eyebrow
          )
        ) : null}
        <TitleTag
          className={cn(
            "font-display text-2xl font-semibold text-gray-900 break-words",
            keepsDefaultSize && "sm:text-3xl",
            titleClassName
          )}
        >
          {title}
        </TitleTag>
        {description ? (
          <p
            className={cn(
              "mt-2 text-sm text-gray-600 sm:text-base",
              descriptionClassName
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="w-full sm:w-auto sm:shrink-0">{action}</div> : null}
    </div>
  );
}
