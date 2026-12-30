"use client";

import { useCallback, useState, type ImgHTMLAttributes, type ReactNode } from "react";

interface FallbackImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "width" | "height" | "onError"> {
  src?: string | null;
  alt: string;
  width: number;
  height: number;
  /** Lo que se ve si no hay URL o la imagen no carga. */
  fallback: ReactNode;
}

/**
 * `<img>` para logos y fotos, que pueden venir de cualquier host
 * (`next/image` exigiría `images.remotePatterns`).
 */
export function FallbackImage({
  src,
  alt,
  fallback,
  loading = "lazy",
  ...props
}: FallbackImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  // Si falló antes de hidratar, `onError` ya no llegará: se vuelve a pedir.
  const retryIfBroken = useCallback(
    (image: HTMLImageElement | null) => {
      if (src && image?.complete && image.naturalWidth === 0) image.src = src;
    },
    [src]
  );

  if (!src || src === failedSrc) return <>{fallback}</>;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- URL libre: next/image la rechazaría.
    <img
      {...props}
      ref={retryIfBroken}
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );
}
