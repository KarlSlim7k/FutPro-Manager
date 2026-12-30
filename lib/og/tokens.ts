/** Tokens de las tarjetas sociales 1:1 ("Cancha y Cal", ver app/globals.css). */

export const OG_SIZE = { width: 1080, height: 1080 } as const;

/**
 * Retícula 1:1 con zona segura central. Lo protagonista vive en `center`
 * (y 240..840). Un recorte 1.91:1 conserva unos 565 px de alto (y 257..823),
 * por eso el centro lleva además `paddingY`.
 */
export const OG_SAFE_ZONE = {
  top: { y: 0, height: 240 },
  center: { y: 240, height: 600, paddingX: 72, paddingY: 24 },
  bottom: { y: 840, height: 240 },
} as const;

export const OG_COLORS = {
  deep: "#12110f",
  bg: "#161513",
  card: "#1c1a18",
  raised: "#262421",
  ink: "#efe9de",
  soft: "#aaa398",
  muted: "#928b81",
  line: "rgba(239, 233, 222, 0.12)",
  lineStrong: "rgba(239, 233, 222, 0.22)",
  accent: "#12a678",
  accentStrong: "#0a7a56",
  warn: "#e0b252",
  bad: "#f0867f",
} as const;

export const OG_FONTS = {
  display: "Bricolage Grotesque",
  body: "Inter",
} as const;

function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG entre dos colores `#rrggbb`. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Color de equipo o liga apto para texto y acentos sobre `deep` (WCAG AA,
 * 4.5:1). Acepta `#rrggbb` y `#rgb` (la base permite ambos); si no es válido
 * o es demasiado oscuro, devuelve `fallback`.
 */
export function resolveSafeAccentColor(
  hex: string | null | undefined,
  fallback: string = OG_COLORS.accent
): string {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex?.trim() ?? "");
  if (!match) return fallback;

  const digits =
    match[1].length === 3
      ? Array.from(match[1], (d) => d + d).join("")
      : match[1];
  const color = `#${digits.toLowerCase()}`;

  return contrastRatio(color, OG_COLORS.deep) >= 4.5 ? color : fallback;
}

/** Recorta a `maxChars` caracteres contando la elipsis. */
export function truncateText(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  // Array.from no parte pares subrogados (emojis en nombres de equipo).
  const chars = Array.from(clean);
  if (chars.length <= maxChars) return clean;
  if (maxChars <= 0) return "";
  return `${chars.slice(0, maxChars - 1).join("").trimEnd()}…`;
}
