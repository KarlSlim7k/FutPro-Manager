const BASE = "http://internal.invalid";

/**
 * Convierte un destino recibido por URL en una ruta interna segura.
 * Se interpreta igual que en el navegador, así que `/\evil.com`, `//evil.com`
 * o rutas con tabuladores y saltos de línea no pueden salir del sitio.
 */
export function safeInternalPath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value || !value.startsWith("/")) return fallback;

  try {
    const url = new URL(value, BASE);
    // `/.//evil.com` conserva el origen, pero su ruta resultante es `//evil.com`.
    if (url.origin !== BASE || url.pathname.startsWith("//")) return fallback;
    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
}
