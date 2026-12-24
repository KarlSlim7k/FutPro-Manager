"use client";

import { openCookieSettings } from "@/components/privacy/cookie-consent";

export function CookieSettingsButton() {
  return (
    <button
      type="button"
      onClick={openCookieSettings}
      className="pub-focus rounded text-pub-soft transition-colors duration-150 hover:text-pub-ink hover:underline"
    >
      Preferencias de cookies
    </button>
  );
}
