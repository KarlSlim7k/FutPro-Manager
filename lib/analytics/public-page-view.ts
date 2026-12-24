// Solo se cuentan visitas a páginas públicas de contenido. Quedan fuera el panel,
// el acceso, el cambio de contraseña y las credenciales, porque sus URL pueden
// llevar datos de la cuenta o de una persona.
const PUBLIC_PATHS = ["/", "/explorar", "/ligas", "/contacto", "/privacidad", "/terminos"];

/**
 * URL que se puede enviar a la analítica, o null si la visita no debe contarse.
 * Quita la consulta y el fragmento, y oculta el identificador del jugador.
 */
export function toPublicPageViewUrl(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (!PUBLIC_PATHS.includes(path) && !path.startsWith("/liga/")) return null;

  return url.origin + path.replace(/^(\/liga\/[^/]+\/players)\/.+$/, "$1/[playerId]");
}
