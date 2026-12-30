"use client";

import { useState } from "react";
import { Share2, Check, Copy, MessageCircle, Download } from "lucide-react";
import { publicButtonClass } from "@/components/public/public-button";
import {
  slugifyFilename,
  useCanNativeShare,
  useShareCard,
} from "@/components/social/share-image";
import { buildWhatsAppShareUrl, buildTwitterShareUrl } from "@/lib/social/share-formatter";

interface SocialShareButtonsProps {
  shareText: string;
  shareUrl?: string;
  title?: string;
  variant?: "compact" | "full";
  className?: string;
  /** Tarjeta 1:1; con ella aparece el botón para descargarla. */
  imageUrl?: string;
  downloadFilename?: string;
}

export function SocialShareButtons({
  shareText,
  shareUrl,
  title = "Compartir",
  variant = "compact",
  className = "",
  imageUrl,
  downloadFilename,
}: SocialShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const canNativeShare = useCanNativeShare();
  const { busy, message, download, share } = useShareCard();

  const getResolvedUrl = () => {
    if (shareUrl) return shareUrl;
    if (typeof window !== "undefined") return window.location.href;
    return "";
  };

  const getFilename = () =>
    downloadFilename || (title === "Compartir" ? "tarjeta-futpro" : slugifyFilename(title));

  const handleNativeShare = async () => {
    const shared = await share({
      title,
      text: shareText,
      url: getResolvedUrl(),
      imageUrl,
      filename: getFilename(),
    });
    if (!shared) await handleCopyLink();
  };

  const handleCopyLink = async () => {
    const url = getResolvedUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard write error fallback
    }
  };

  const handleWhatsApp = () => {
    const url = getResolvedUrl();
    const fullText = shareText.includes(url) ? shareText : `${shareText}\n${url}`.trim();
    window.open(buildWhatsAppShareUrl(fullText), "_blank", "noopener,noreferrer");
  };

  const handleTwitter = () => {
    const url = getResolvedUrl();
    window.open(buildTwitterShareUrl(shareText, url), "_blank", "noopener,noreferrer");
  };

  const downloadButton = (label: string, buttonVariant: "secondary" | "ghost") =>
    imageUrl ? (
      <button
        type="button"
        onClick={() => download(imageUrl, getFilename())}
        disabled={busy !== null}
        className={publicButtonClass({ variant: buttonVariant, size: "sm" })}
      >
        <Download className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        <span>{busy === "download" ? "Descargando..." : label}</span>
      </button>
    ) : null;

  // Vacío no ocupa lugar, pero sigue en la página para que se anuncie al llenarse.
  const status = imageUrl ? (
    <p role="status" className="w-full text-sm text-pub-warn empty:sr-only">
      {message}
    </p>
  ) : null;

  if (variant === "compact") {
    // Acciones discretas: en la ficha de equipo compiten con "Seguir equipo",
    // así que van todas como botones fantasma.
    return (
      <div className={`inline-flex flex-wrap items-center gap-1 ${className}`}>
        <button
          type="button"
          onClick={handleWhatsApp}
          className={publicButtonClass({ variant: "ghost", size: "sm" })}
          title="Compartir por WhatsApp"
        >
          <MessageCircle className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          <span>WhatsApp</span>
        </button>

        <button
          type="button"
          onClick={handleTwitter}
          className={publicButtonClass({ variant: "ghost", size: "sm", className: "min-w-11 sm:min-w-0" })}
          title="Compartir en X / Twitter"
          aria-label="Compartir en X"
        >
          <span aria-hidden="true">X</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          className={publicButtonClass({ variant: "ghost", size: "sm" })}
          title="Copiar enlace"
        >
          {copied ? (
            <Check className="h-4 w-4 text-pub-accent" strokeWidth={1.5} aria-hidden />
          ) : (
            <Copy className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          )}
          <span aria-live="polite">{copied ? "Copiado" : "Copiar"}</span>
        </button>

        {downloadButton("Imagen 1:1", "ghost")}
        {status}
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleWhatsApp}
        className={publicButtonClass({ variant: "primary", size: "sm" })}
      >
        <MessageCircle className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        <span>Compartir en WhatsApp</span>
      </button>

      <button
        type="button"
        onClick={handleTwitter}
        className={publicButtonClass({ variant: "secondary", size: "sm" })}
      >
        <span aria-hidden="true">X</span>
        <span>Postear en X</span>
      </button>

      {canNativeShare && (
        <button
          type="button"
          onClick={handleNativeShare}
          disabled={busy !== null}
          className={publicButtonClass({ variant: "secondary", size: "sm" })}
        >
          <Share2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          <span>{busy === "share" ? "Preparando..." : "Compartir"}</span>
        </button>
      )}

      {downloadButton("Descargar tarjeta", "secondary")}

      <button
        type="button"
        onClick={handleCopyLink}
        className={publicButtonClass({ variant: "ghost", size: "sm" })}
      >
        {copied ? (
          <Check className="h-4 w-4 text-pub-accent" strokeWidth={1.5} aria-hidden />
        ) : (
          <Copy className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        )}
        <span aria-live="polite">{copied ? "Enlace copiado" : "Copiar enlace"}</span>
      </button>
      {status}
    </div>
  );
}
