"use client";

import { useState } from "react";
import { Share2, Check, Copy, MessageCircle } from "lucide-react";
import { publicButtonClass } from "@/components/public/public-button";
import { buildWhatsAppShareUrl, buildTwitterShareUrl } from "@/lib/social/share-formatter";

interface SocialShareButtonsProps {
  shareText: string;
  shareUrl?: string;
  title?: string;
  variant?: "compact" | "full";
  className?: string;
}

export function SocialShareButtons({
  shareText,
  shareUrl,
  title = "Compartir",
  variant = "compact",
  className = "",
}: SocialShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  const getResolvedUrl = () => {
    if (shareUrl) return shareUrl;
    if (typeof window !== "undefined") return window.location.href;
    return "";
  };

  const handleNativeShare = async () => {
    const url = getResolvedUrl();
    if (navigator?.share) {
      try {
        await navigator.share({
          title,
          text: shareText,
          url,
        });
        return;
      } catch {
        // User cancelled or share failed, fallback gracefully
      }
    }
    handleCopyLink();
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

      {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
        <button
          type="button"
          onClick={handleNativeShare}
          className={publicButtonClass({ variant: "secondary", size: "sm" })}
        >
          <Share2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          <span>Compartir</span>
        </button>
      )}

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
    </div>
  );
}
