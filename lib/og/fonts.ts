import { readFile } from "node:fs/promises";
import path from "node:path";
import { OG_FONTS } from "./tokens";

export interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 500 | 700 | 800;
  style: "normal";
}

async function toArrayBuffer(file: Promise<Buffer>): Promise<ArrayBuffer> {
  const buffer = await file;
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer;
}

let cachedFonts: Promise<OgFont[]> | null = null;

async function readFonts(): Promise<OgFont[]> {
  // Rutas literales: así el trazado de archivos de Next incluye cada .ttf.
  const [interMedium, interBold, bricolageBold, bricolageExtraBold] =
    await Promise.all([
      toArrayBuffer(
        readFile(path.join(process.cwd(), "lib/og/fonts/Inter-Medium.ttf"))
      ),
      toArrayBuffer(
        readFile(path.join(process.cwd(), "lib/og/fonts/Inter-Bold.ttf"))
      ),
      toArrayBuffer(
        readFile(
          path.join(process.cwd(), "lib/og/fonts/BricolageGrotesque-Bold.ttf")
        )
      ),
      toArrayBuffer(
        readFile(
          path.join(
            process.cwd(),
            "lib/og/fonts/BricolageGrotesque-ExtraBold.ttf"
          )
        )
      ),
    ]);

  // La primera fuente es la predeterminada de Satori.
  return [
    { name: OG_FONTS.body, data: interMedium, weight: 500, style: "normal" },
    { name: OG_FONTS.body, data: interBold, weight: 700, style: "normal" },
    { name: OG_FONTS.display, data: bricolageBold, weight: 700, style: "normal" },
    {
      name: OG_FONTS.display,
      data: bricolageExtraBold,
      weight: 800,
      style: "normal",
    },
  ];
}

/** Lee las fuentes una sola vez por proceso. */
export function loadOgFonts(): Promise<OgFont[]> {
  cachedFonts ??= readFonts().catch((error) => {
    // Un fallo de lectura no debe quedar cacheado.
    cachedFonts = null;
    throw error;
  });
  return cachedFonts;
}
