"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { publicButtonClass } from "@/components/public/public-button";

export function PublicShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable: no-op
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className={publicButtonClass({ variant: "secondary", size: "sm" })}
    >
      {copied ? (
        <Check className="h-4 w-4 text-pub-accent" strokeWidth={1.5} aria-hidden />
      ) : (
        <Share2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
      )}
      <span aria-live="polite">{copied ? "Enlace copiado" : "Compartir"}</span>
    </button>
  );
}
