"use client";

import { useState } from "react";
import { Share2, Download, MessageCircle, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { publicButtonClass } from "@/components/public/public-button";
import {
  ogImagePath,
  slugifyFilename,
  useCanNativeShare,
  useShareCard,
} from "@/components/social/share-image";
import { isMatchScoreVisible } from "@/lib/labels/status-labels";
import type { MatchStatus } from "@/types/database";

interface MatchShareCardProps {
  leagueName: string;
  seasonName?: string;
  roundName?: string | null;
  homeTeamName: string;
  awayTeamName: string;
  homeScore: number | null;
  awayScore: number | null;
  matchStatus: string;
  matchDate: string;
  matchUrl?: string;
  theme?: "light" | "dark";
  /** Tarjeta a descargar. Por omisión, la opengraph-image de la página del partido. */
  imageUrl?: string;
  downloadFilename?: string;
}

export function MatchShareCard({
  leagueName,
  seasonName,
  roundName,
  homeTeamName,
  awayTeamName,
  homeScore,
  awayScore,
  matchStatus,
  matchDate,
  matchUrl,
  theme = "light",
  imageUrl,
  downloadFilename,
}: MatchShareCardProps) {
  const [copied, setCopied] = useState(false);
  const canNativeShare = useCanNativeShare();
  const { busy, message, download, share } = useShareCard();

  // Un 0 - 0 de la base no es un marcador real si el partido no ha empezado o el marcador no está disponible.
  const scoreText =
    isMatchScoreVisible(matchStatus as MatchStatus) && homeScore !== null && awayScore !== null
      ? `${homeScore} - ${awayScore}`
      : isMatchScoreVisible(matchStatus as MatchStatus)
        ? "No disponible"
        : "vs";

  // matchUrl llega relativo; lo que se comparte necesita el dominio.
  const getMatchUrl = () => new URL(matchUrl || window.location.href, window.location.origin).href;

  const getImageUrl = () => imageUrl || ogImagePath(new URL(getMatchUrl()).pathname);

  const getFilename = () =>
    downloadFilename || slugifyFilename(`partido ${homeTeamName} vs ${awayTeamName}`);

  // El texto que se comparte por WhatsApp conserva sus emojis.
  const getShareText = () => {
    const statusText = matchStatus === "completed" ? "Resultado Final" : "Partido";
    return `⚽ *${leagueName}* (${statusText})\n\n🟢 *${homeTeamName}* ${scoreText} *${awayTeamName}* 🔴\n📅 ${matchDate}${roundName ? ` • ${roundName}` : ""}`;
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(
      `${getShareText()}\n\n👉 Sigue el partido en vivo y consulta las incidencias:\n${getMatchUrl()}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank", "noopener,noreferrer");
  };

  const handleCopyLink = async () => {
    if (navigator?.clipboard) {
      try {
        await navigator.clipboard.writeText(getMatchUrl());
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // portapapeles no disponible: sin cambios en la interfaz
      }
    }
  };

  const handleNativeShare = async () => {
    const shared = await share({
      title: [`${homeTeamName} vs ${awayTeamName}`, seasonName].filter(Boolean).join(" • "),
      text: getShareText(),
      url: getMatchUrl(),
      imageUrl: getImageUrl(),
      filename: getFilename(),
    });
    if (!shared) await handleCopyLink();
  };

  const handleDownloadImage = () => download(getImageUrl(), getFilename());

  const downloadLabel = busy === "download" ? "Descargando..." : "Descargar imagen 1:1";

  // Vacío no ocupa lugar, pero sigue en la página para que se anuncie al llenarse.
  const status = (
    <p
      role="status"
      className={`w-full text-sm empty:sr-only ${theme === "dark" ? "text-pub-warn" : "text-amber-700"}`}
    >
      {message}
    </p>
  );

  if (theme === "dark") {
    // Pantallas públicas: WhatsApp es la acción principal; descargar, secundaria;
    // copiar el enlace, la más discreta.
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleShareWhatsApp}
          className={publicButtonClass({ variant: "primary", size: "sm", className: "w-full sm:w-auto" })}
        >
          <MessageCircle className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          <span>Enviar por WhatsApp</span>
        </button>

        {canNativeShare ? (
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={busy !== null}
            className={publicButtonClass({ variant: "secondary", size: "sm", className: "w-full sm:w-auto" })}
          >
            <Share2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            <span>{busy === "share" ? "Preparando..." : "Compartir tarjeta"}</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={handleDownloadImage}
          disabled={busy !== null}
          className={publicButtonClass({ variant: "secondary", size: "sm", className: "w-full sm:w-auto" })}
        >
          <Download className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          <span>{downloadLabel}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          className={publicButtonClass({ variant: "ghost", size: "sm", className: "w-full sm:w-auto" })}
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

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={handleShareWhatsApp}
        className="flex items-center gap-2 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 border-emerald-300"
      >
        <MessageCircle className="h-4 w-4 text-emerald-500" />
        <span>Enviar por WhatsApp</span>
      </Button>

      {canNativeShare ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleNativeShare}
          disabled={busy !== null}
          className="flex items-center gap-2 text-xs font-semibold text-gray-700 hover:text-gray-900 border-gray-300"
        >
          <Share2 className="h-4 w-4 text-gray-500" />
          <span>{busy === "share" ? "Preparando..." : "Compartir tarjeta"}</span>
        </Button>
      ) : null}

      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={handleDownloadImage}
        disabled={busy !== null}
        className="flex items-center gap-2 text-xs font-semibold text-gray-700 hover:text-gray-900 border-gray-300"
      >
        <Download className="h-4 w-4 text-gray-500" />
        <span>{downloadLabel}</span>
      </Button>

      <Button
        type="button"
        variant="ghost"
        onClick={handleCopyLink}
        className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? "Enlace copiado" : "Copiar enlace"}</span>
      </Button>

      {status}
    </div>
  );
}
