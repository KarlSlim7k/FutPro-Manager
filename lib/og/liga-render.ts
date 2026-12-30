/** Piezas comunes de las tarjetas de liga: encabezado, vacíos y respaldo. */
import { createElement as h, type ReactElement } from "react";
import { OgCanvas, OgFooter, OgHeader } from "./primitives";
import { renderOgCard, type RenderOgOptions } from "./render-og";
import { OG_COLORS, OG_FONTS, truncateText } from "./tokens";

export interface LigaCard extends RenderOgOptions {
  element: ReactElement;
}

/** Caché corta para lo que puede corregirse pronto: vivo, respaldo y errores. */
export const SHORT_CACHE: RenderOgOptions = {
  cacheSeconds: 60,
  staleSeconds: 60,
};

/**
 * La marca de cal ocupa los primeros 36 px: con este margen el encabezado de dos
 * filas queda centrado entre esa línea y la zona central.
 */
export const LIGA_TOP_STYLE = {
  display: "flex",
  flexDirection: "column",
  width: "100%",
  marginTop: 36,
} as const;

/** Franja superior con el nombre de la liga y el título de la sección. */
export function ligaTop({
  name,
  logoDataUri,
  subtitle,
  title,
}: {
  name: string;
  logoDataUri: string | null;
  subtitle?: string;
  title: string;
}): ReactElement {
  return h(
    "div",
    { style: LIGA_TOP_STYLE },
    h(OgHeader, { name, logoDataUri, subtitle }),
    h(
      "div",
      {
        style: {
          display: "flex",
          marginTop: 10,
          fontFamily: OG_FONTS.display,
          fontWeight: 800,
          fontSize: 44,
          lineHeight: 1.15,
          color: OG_COLORS.accent,
        },
      },
      truncateText(title, 36)
    )
  );
}

export function ligaEmpty(title: string, detail: string): ReactElement {
  return h(
    "div",
    {
      style: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
      },
    },
    h(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: "center",
          fontFamily: OG_FONTS.display,
          fontWeight: 800,
          fontSize: 72,
          lineHeight: 1.1,
          textWrap: "balance",
        },
      },
      title
    ),
    h(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: "center",
          marginTop: 24,
          fontSize: 32,
          color: OG_COLORS.soft,
          textWrap: "balance",
        },
      },
      detail
    )
  );
}

/** Tarjeta genérica: no contiene ningún dato de la liga. */
function fallbackCard(): ReactElement {
  return h(OgCanvas, {
    top: h(OgHeader, { badge: "Portal de Liga" }),
    center: ligaEmpty(
      "Consulta tu liga en línea",
      "Tabla de posiciones, partidos y estadísticas"
    ),
    bottom: h(OgFooter, { meta: "Fútbol amateur" }),
  });
}

/**
 * Renderiza la tarjeta de una ruta. Si `build` devuelve `null` (no existe o no
 * es pública) o algo falla, sale el respaldo genérico: nunca un error 500.
 */
export async function renderLigaCard(
  route: string,
  build: () => Promise<LigaCard | null>
): Promise<Response> {
  try {
    const card = await build();
    if (card) {
      const { element, ...options } = card;
      return await renderOgCard(element, options);
    }
  } catch (error) {
    console.error(`[og/liga/${route}] Unable to render card`, error);
  }
  return renderOgCard(fallbackCard(), SHORT_CACHE);
}
