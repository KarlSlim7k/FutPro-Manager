import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { createElement as h } from "react";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  OgCanvas,
  OgCrest,
  OgFooter,
  OgHeader,
  OgMetricPill,
  OgStatusBadge,
} from "./primitives";
import { OG_MAX_BYTES, renderOgCard } from "./render-og";

async function renderAndCheck(name: string, element: Parameters<typeof renderOgCard>[0]) {
  const response = await renderOgCard(element);
  const png = Buffer.from(await response.arrayBuffer());

  // OG_PREVIEW_DIR=<carpeta> guarda las tarjetas para revisarlas a ojo.
  if (process.env.OG_PREVIEW_DIR) {
    await writeFile(path.join(process.env.OG_PREVIEW_DIR, `${name}.png`), png);
  }
  console.info(`[og] ${name}: ${png.length} bytes`);

  expect(png.subarray(0, 4).toString("latin1")).toBe("\x89PNG");
  expect(await sharp(png).metadata()).toMatchObject({ width: 1080, height: 1080 });
  expect(png.length).toBeLessThanOrEqual(OG_MAX_BYTES);
  return response;
}

function card(crest: string | null) {
  return h(OgCanvas, {
    top: h(OgHeader, {
      name: "Liga Municipal de Fútbol Amateur de Perote",
      logoDataUri: crest,
      subtitle: "Clausura 2026",
      badge: "Jornada 12",
    }),
    center: h(
      "div",
      { style: { display: "flex", flexDirection: "column", alignItems: "center" } },
      h(
        "div",
        { style: { display: "flex", justifyContent: "center" } },
        h(OgCrest, { dataUri: crest, name: "Águilas FC", size: 260 }),
        h(
          "div",
          { style: { display: "flex", margin: "0 60px" } },
          h(OgCrest, { dataUri: null, name: "Lobos", size: 260 })
        )
      ),
      h(
        "div",
        { style: { display: "flex", marginTop: 32 } },
        h(OgStatusBadge, { status: "in_progress" })
      ),
      h(
        "div",
        { style: { display: "flex", width: "100%", marginTop: 32 } },
        h(OgMetricPill, { value: 22, label: "Puntos" })
      )
    ),
    bottom: h(OgFooter, { meta: "Unidad Deportiva Municipal" }),
  });
}

describe("renderOgCard", () => {
  it("genera un PNG 1080×1080 de 300 KB como máximo con caché pública", async () => {
    const response = await renderAndCheck("smoke", card(null));

    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("cache-control")).toBe(
      "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"
    );
  }, 30_000);

  it("sigue bajo el límite con imágenes difíciles de comprimir", async () => {
    // Ruido puro a 260 px: el peor caso de escudos o fotos.
    const noise = await sharp(randomBytes(260 * 260 * 3), {
      raw: { width: 260, height: 260, channels: 3 },
    })
      .png()
      .toBuffer();
    await renderAndCheck("noisy", card(`data:image/png;base64,${noise.toString("base64")}`));
  }, 30_000);
});
