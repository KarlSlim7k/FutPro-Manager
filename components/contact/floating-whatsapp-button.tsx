"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { buildWhatsAppLink, WHATSAPP_DEFAULT_MESSAGE } from "@/lib/site";
import { COOKIE_SETTINGS_EVENT, readCookieConsent } from "@/components/privacy/cookie-consent";

// Only renders once a dedicated WhatsApp number is configured.
export function FloatingWhatsAppButton() {
  const [hasCookieBanner, setHasCookieBanner] = useState(false);
  const href = buildWhatsAppLink(WHATSAPP_DEFAULT_MESSAGE);

  useEffect(() => {
    // Si no ha aceptado cookies, el banner estará visible inicialmente
    const timer = window.setTimeout(() => {
      if (!readCookieConsent()) {
        setHasCookieBanner(true);
      }
    }, 0);

    const handleBannerChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ open?: boolean }>;
      setHasCookieBanner(Boolean(customEvent.detail?.open));
    };

    const handleOpenSettings = () => {
      setHasCookieBanner(true);
    };

    window.addEventListener("futpro:cookie-banner-change", handleBannerChange);
    window.addEventListener(COOKIE_SETTINGS_EVENT, handleOpenSettings);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("futpro:cookie-banner-change", handleBannerChange);
      window.removeEventListener(COOKIE_SETTINGS_EVENT, handleOpenSettings);
    };
  }, []);

  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`pub-focus fixed right-4 z-40 flex min-h-11 items-center gap-2 rounded-lg border border-pub-line-strong bg-pub-raised px-4 py-3 text-sm font-medium text-pub-ink transition-colors duration-150 hover:border-pub-muted touch-manipulation select-none sm:right-6 ${
        hasCookieBanner
          ? "bottom-[calc(env(safe-area-inset-bottom,0px)+11.5rem)] sm:bottom-[calc(env(safe-area-inset-bottom,0px)+6.5rem)]"
          : "bottom-[calc(env(safe-area-inset-bottom,0px)+1rem)] sm:bottom-6"
      }`}
      aria-label="Contactar por WhatsApp"
    >
      <MessageCircle className="h-5 w-5 shrink-0" strokeWidth={1.5} aria-hidden />
      <span className="hidden sm:inline">¿Dudas? Chatea con nosotros</span>
    </a>
  );
}
