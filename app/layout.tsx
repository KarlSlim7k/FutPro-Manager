import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { PublicAnalytics } from "@/components/analytics/public-analytics";
import { CookieBanner } from "@/components/privacy/cookie-banner";
import { GlobalSearchModal } from "@/components/search/global-search-modal";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

// Solo para titulares y marcadores de las pantallas públicas (clase font-display).
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-bricolage",
});

export const viewport: Viewport = {
  themeColor: "#059669",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: {
    default: "FutPro Manager",
    template: "%s | FutPro Manager",
  },
  description:
    "Plataforma para administrar ligas, equipos, jugadores y partidos de fútbol amateur.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FutPro Manager",
  },
  openGraph: {
    siteName: "FutPro Manager",
    locale: "es_MX",
    type: "website",
    images: [{ url: "/og/futpro-manager.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og/futpro-manager.jpg"],
  },
  icons: {
    icon: [
      { url: "/FP-M.ico", sizes: "256x256", type: "image/x-icon" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/FP-M.ico",
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${inter.variable} ${bricolage.variable}`}>
      <body className={`${inter.className} bg-gray-50 text-gray-900 antialiased`}>
        {children}
        <CookieBanner />
        <GlobalSearchModal />
        {/* Solo en producción: las vistas previas y el entorno local no cuentan visitas. */}
        {process.env.VERCEL_ENV === "production" ? <PublicAnalytics /> : null}
      </body>
    </html>
  );
}
