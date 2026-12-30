import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import { loadOgFonts } from "./fonts";
import { OG_SIZE } from "./tokens";

/** WhatsApp descarta la vista previa por encima de ~300 KB. */
export const OG_MAX_BYTES = 300 * 1024;
const PALETTE_THRESHOLD = 260 * 1024;

async function compressPng(source: Buffer): Promise<Buffer> {
  try {
    const { default: sharp } = await import("sharp");
    let best: Buffer = await sharp(source)
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toBuffer();
    if (best.length > source.length) best = source;

    // Cada paso reduce colores solo si el anterior sigue pesando demasiado.
    for (const colours of [256, 128, 64]) {
      if (best.length <= PALETTE_THRESHOLD) break;
      const candidate = await sharp(source)
        .png({ compressionLevel: 9, palette: true, colours, effort: 8 })
        .toBuffer();
      if (candidate.length < best.length) best = candidate;
    }
    return best;
  } catch (error) {
    console.error("[og] Unable to compress card", error);
    return source;
  }
}

export interface RenderOgOptions {
  cacheSeconds?: number;
  staleSeconds?: number;
}

/** Renderiza una tarjeta 1080×1080 con las fuentes de marca y la comprime. */
export async function renderOgCard(
  element: ReactElement,
  { cacheSeconds = 3600, staleSeconds = 86400 }: RenderOgOptions = {}
): Promise<Response> {
  const fonts = await loadOgFonts();
  const image = new ImageResponse(element, { ...OG_SIZE, fonts });
  const png = await compressPng(Buffer.from(await image.arrayBuffer()));

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": `public, max-age=300, s-maxage=${cacheSeconds}, stale-while-revalidate=${staleSeconds}`,
    },
  });
}
