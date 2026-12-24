"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { toPublicPageViewUrl } from "@/lib/analytics/public-page-view";

function onlyPublicPages(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = toPublicPageViewUrl(event.url);
  return url ? { ...event, url } : null;
}

/** Conteo de visitas sin cookies (Vercel Web Analytics), solo en páginas públicas. */
export function PublicAnalytics() {
  return <Analytics beforeSend={onlyPublicPages} />;
}
