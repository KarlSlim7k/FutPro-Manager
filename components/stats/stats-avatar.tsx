import { FallbackImage } from "@/components/ui/fallback-image";
import { cn } from "@/lib/utils";

interface StatsAvatarProps {
  src?: string | null;
  name: string;
  /** `cover` para fotos de jugadores, `contain` para escudos. */
  fit?: "cover" | "contain";
  className?: string;
}

/** Foto o escudo redondo de 32px; sin imagen muestra la inicial. */
export function StatsAvatar({ src, name, fit = "cover", className }: StatsAvatarProps) {
  return (
    <span
      className={cn(
        "relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-pub-line bg-pub-raised",
        className
      )}
    >
      <FallbackImage
        src={src}
        alt=""
        width={32}
        height={32}
        className={cn("h-full w-full", fit === "contain" ? "object-contain" : "object-cover")}
        fallback={
          <span
            aria-hidden
            className="flex h-full w-full items-center justify-center text-xs font-medium text-pub-muted"
          >
            {name.charAt(0).toUpperCase()}
          </span>
        }
      />
    </span>
  );
}
