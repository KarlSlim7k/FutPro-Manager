import { isIP } from "node:net";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 3;

export interface FetchImageOptions {
  timeoutMs?: number;
  maxSizePx?: number;
}

/**
 * Las URLs de escudos y fotos las escriben usuarios: no se permite apuntar a la
 * red interna. El host de Supabase configurado se admite siempre (en local es
 * 127.0.0.1). No cubre DNS que resuelva a una IP privada.
 */
function isAllowedUrl(url: URL): boolean {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl && URL.canParse(supabaseUrl)) {
    if (url.origin === new URL(supabaseUrl).origin) return true;
  }

  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || /\.(localhost|local|internal)$/.test(host)) {
    return false;
  }
  if (isIP(host) === 4) {
    const [a, b] = host.split(".").map(Number);
    return !(
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  }
  if (isIP(host) === 6) {
    return !/^(::|f[cd]|fe[89ab])/.test(host);
  }
  return true;
}

/** Descarga siguiendo redirecciones a mano para validar cada destino. */
async function fetchFollowing(
  initialUrl: URL,
  signal: AbortSignal
): Promise<Response | null> {
  let url = initialUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!isAllowedUrl(url)) return null;
    const response = await fetch(url, { signal, redirect: "manual" });
    if (response.status < 300 || response.status >= 400) return response;

    const location = response.headers.get("location");
    await response.body?.cancel();
    if (!location) return null;
    url = new URL(location, url);
  }
  return null;
}

async function readCapped(response: Response): Promise<Buffer | null> {
  if (Number(response.headers.get("content-length")) > MAX_BYTES) return null;
  if (!response.body) return null;

  const chunks: Uint8Array[] = [];
  let total = 0;
  // Salir del bucle cancela el stream.
  for await (const chunk of response.body) {
    total += chunk.byteLength;
    if (total > MAX_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/**
 * Descarga una imagen externa y la devuelve como data URI PNG (con
 * transparencia) o JPEG, de `maxSizePx` como máximo. Ante cualquier problema
 * devuelve `null` para que la tarjeta dibuje el respaldo en lugar de fallar.
 */
export async function fetchSafeImageDataUri(
  url: string | null | undefined,
  { timeoutMs = 2000, maxSizePx = 240 }: FetchImageOptions = {}
): Promise<string | null> {
  if (!url || !URL.canParse(url)) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchFollowing(new URL(url), controller.signal);
    const type = response?.headers.get("content-type")?.toLowerCase() ?? "";
    if (!response?.ok || !type.startsWith("image/")) {
      await response?.body?.cancel();
      return null;
    }

    const source = await readCapped(response);
    if (!source) return null;

    const { default: sharp } = await import("sharp");
    const image = sharp(source, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({
        width: maxSizePx,
        height: maxSizePx,
        fit: "inside",
        withoutEnlargement: true,
      });
    const { hasAlpha } = await sharp(source).metadata();

    const output = hasAlpha
      ? await image.png({ compressionLevel: 9 }).toBuffer()
      : await image.jpeg({ quality: 85 }).toBuffer();

    return `data:image/${hasAlpha ? "png" : "jpeg"};base64,${output.toString("base64")}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    // Cierra la conexión si se salió antes de leer todo el cuerpo.
    controller.abort();
  }
}
