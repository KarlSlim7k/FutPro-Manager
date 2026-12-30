"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";
import {
  COOKIE_SETTINGS_EVENT,
  readCookieConsent,
  writeCookieConsent,
} from "@/components/privacy/cookie-consent";
import { publicButtonClass } from "@/components/public/public-button";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const needsConsent = !readCookieConsent();
      if (needsConsent) {
        setVisible(true);
        window.dispatchEvent(new CustomEvent("futpro:cookie-banner-change", { detail: { open: true } }));
      }
    }, 0);
    const reopen = () => {
      setVisible(true);
      window.dispatchEvent(new CustomEvent("futpro:cookie-banner-change", { detail: { open: true } }));
    };
    window.addEventListener(COOKIE_SETTINGS_EVENT, reopen);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(COOKIE_SETTINGS_EVENT, reopen);
    };
  }, []);

  const decide = useCallback((optional: boolean) => {
    writeCookieConsent(optional);
    setVisible(false);
    window.dispatchEvent(new CustomEvent("futpro:cookie-banner-change", { detail: { open: false } }));
  }, []);

  // Publica su alto para que lo pegado al borde inferior del panel móvil suba con él.
  const publishHeight = useCallback((banner: HTMLDivElement | null) => {
    if (!banner) return;
    const { style } = document.documentElement;
    const publish = () => style.setProperty("--cookie-banner-h", `${banner.offsetHeight}px`);
    publish();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(publish);
    observer?.observe(banner);
    return () => {
      observer?.disconnect();
      style.removeProperty("--cookie-banner-h");
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      ref={publishHeight}
      data-cookie-banner
      role="dialog"
      aria-live="polite"
      aria-label="Aviso de cookies"
      className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.5rem)] sm:px-6 sm:pb-6"
    >
      {/* Superficie elevada con filete: se distingue igual sobre el fondo oscuro público y sobre el dashboard claro. */}
      <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-xl border border-pub-line-strong bg-pub-raised p-3 text-pub-ink shadow-lg shadow-black/25 sm:gap-4 sm:px-4">
        <Cookie
          className="hidden h-5 w-5 shrink-0 text-pub-soft sm:block"
          strokeWidth={1.5}
          aria-hidden
        />
        <p className="min-w-0 flex-1 text-xs leading-5 text-pub-soft sm:text-sm">
          Solo usamos cookies necesarias para tu sesión y la seguridad del sitio.{" "}
          <Link
            href="/privacidad"
            className="pub-focus rounded font-medium text-pub-accent underline transition-colors duration-150 hover:text-pub-ink hover:no-underline"
          >
            Aviso de privacidad
          </Link>
        </p>
        <button
          type="button"
          onClick={() => decide(false)}
          className={publicButtonClass({
            variant: "primary",
            className: "shrink-0 sm:min-h-11",
          })}
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
