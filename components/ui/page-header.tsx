import * as React from "react";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { TextLink } from "@/components/ui/text-link";
import { SectionHeader } from "@/components/ui/section-header";

export interface PageHeaderProps {
  backHref?: string;
  backLabel?: string;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  backHref,
  backLabel = "Volver",
  eyebrow,
  title,
  description,
  action,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn("space-y-3", className)}>
      {/* En móvil: 44px de área táctil sin mover el título. `sm:mb-3` repone el
          margen de `space-y-3`, que `mb-0` anula. */}
      {backHref ? (
        <TextLink
          href={backHref}
          className="-mt-3 mb-0 flex min-h-11 w-fit gap-1.5 sm:mt-0 sm:mb-3 sm:inline-flex sm:min-h-0 sm:w-auto"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {backLabel}
        </TextLink>
      ) : null}
      <SectionHeader
        eyebrow={eyebrow}
        title={title}
        titleAs="h1"
        description={description}
        action={action}
      />
    </div>
  );
}
