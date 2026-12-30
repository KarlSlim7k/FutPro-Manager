"use client";

import { useState } from "react";
import { Check, Download, Share2 } from "lucide-react";
import { publicButtonClass } from "@/components/public/public-button";
import { slugifyFilename, useShareCard } from "@/components/social/share-image";

interface PublicShareButtonProps {
  title: string;
  shareText?: string;
  /** Tarjeta 1:1: se adjunta al compartir (si se puede) y se ofrece para descargar. */
  imageUrl?: string;
}

export function PublicShareButton({ title, shareText, imageUrl }: PublicShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const { busy, message, download, share } = useShareCard();

  async function handleShare() {
    const url = window.location.href;
    if (await share({ title, text: shareText, url, imageUrl })) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable: no-op
    }
  }

  const shareButton = (
    <button
      type="button"
      onClick={handleShare}
      disabled={busy !== null}
      className={publicButtonClass({ variant: "secondary", size: "sm" })}
    >
      {copied ? (
        <Check className="h-4 w-4 text-pub-accent" strokeWidth={1.5} aria-hidden />
      ) : (
        <Share2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
      )}
      <span aria-live="polite">
        {copied ? "Enlace copiado" : busy === "share" ? "Preparando..." : "Compartir"}
      </span>
    </button>
  );

  if (!imageUrl) return shareButton;

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {shareButton}
      <button
        type="button"
        onClick={() => download(imageUrl, slugifyFilename(title))}
        disabled={busy !== null}
        title="Descargar tarjeta"
        className={publicButtonClass({ variant: "ghost", size: "sm", className: "min-w-11" })}
      >
        <Download className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        {/* En móvil el encabezado es angosto: queda el ícono y el nombre para lectores. */}
        <span className="sr-only sm:not-sr-only">
          {busy === "download" ? "Descargando..." : "Descargar tarjeta"}
        </span>
      </button>
      <p role="status" className="w-full text-right text-sm text-pub-warn empty:sr-only">
        {message}
      </p>
    </div>
  );
}
