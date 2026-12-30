import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSafeImageDataUri } from "./fetch-image";

const URL_OK = "https://cdn.example.com/logo.webp";

function webp(channels: 3 | 4 = 4) {
  return sharp({
    create: {
      width: 600,
      height: 400,
      channels,
      background: { r: 10, g: 120, b: 80, alpha: 0.5 },
    },
  })
    .webp()
    .toBuffer();
}

function imageResponse(body: Uint8Array, type = "image/webp") {
  return new Response(new Uint8Array(body), {
    headers: { "content-type": type },
  });
}

function stubFetch(impl: (url: URL, init: RequestInit) => Promise<Response>) {
  const mock = vi.fn(impl);
  vi.stubGlobal("fetch", mock);
  return mock;
}

async function decode(dataUri: string) {
  return sharp(Buffer.from(dataUri.split(",")[1], "base64")).metadata();
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("fetchSafeImageDataUri", () => {
  it("convierte WebP con transparencia a PNG redimensionado", async () => {
    const body = await webp();
    stubFetch(async () => imageResponse(body));
    const result = await fetchSafeImageDataUri(URL_OK);

    expect(result).toMatch(/^data:image\/png;base64,/);
    expect(await decode(result!)).toMatchObject({ width: 240, height: 160 });
  });

  it("convierte una imagen opaca a JPEG y respeta maxSizePx", async () => {
    const body = await webp(3);
    stubFetch(async () => imageResponse(body));
    const result = await fetchSafeImageDataUri(URL_OK, { maxSizePx: 90 });

    expect(result).toMatch(/^data:image\/jpeg;base64,/);
    expect(await decode(result!)).toMatchObject({ width: 90, height: 60 });
  });

  it("rechaza URLs vacías, inválidas o con otro protocolo sin usar la red", async () => {
    const mock = stubFetch(async () => new Response());
    for (const url of [
      null,
      undefined,
      "",
      "no es url",
      "/relativa.png",
      "file:///etc/passwd",
      "data:image/png;base64,AAAA",
      "ftp://example.com/a.png",
    ]) {
      expect(await fetchSafeImageDataUri(url)).toBeNull();
    }
    expect(mock).not.toHaveBeenCalled();
  });

  it("rechaza destinos de red interna, también tras una redirección", async () => {
    const mock = stubFetch(
      async () =>
        new Response(null, {
          status: 302,
          headers: { location: "http://169.254.169.254/latest" },
        })
    );
    for (const url of [
      "http://localhost/a.png",
      "http://127.0.0.1/a.png",
      "http://2130706433/a.png",
      "http://192.168.1.10/a.png",
      "http://[::1]/a.png",
      "http://[::ffff:127.0.0.1]/a.png",
    ]) {
      expect(await fetchSafeImageDataUri(url)).toBeNull();
    }
    expect(mock).not.toHaveBeenCalled();

    expect(await fetchSafeImageDataUri(URL_OK)).toBeNull();
    expect(mock).toHaveBeenCalledTimes(1);
  });

  it("admite el origen de Supabase configurado aunque sea local", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    const body = await webp();
    stubFetch(async () => imageResponse(body));

    expect(
      await fetchSafeImageDataUri("http://127.0.0.1:54321/storage/logo.webp")
    ).not.toBeNull();
  });

  it("sigue una redirección válida", async () => {
    const body = await webp();
    stubFetch(async (url) =>
      url.pathname === "/logo.webp"
        ? new Response(null, { status: 301, headers: { location: "/v2.webp" } })
        : imageResponse(body)
    );
    expect(await fetchSafeImageDataUri(URL_OK)).not.toBeNull();
  });

  it("devuelve null al agotar el tiempo", async () => {
    stubFetch(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal!.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError"))
          );
        })
    );
    const started = Date.now();
    expect(await fetchSafeImageDataUri(URL_OK, { timeoutMs: 40 })).toBeNull();
    expect(Date.now() - started).toBeLessThan(1500);
  });

  it("devuelve null ante error HTTP, tipo que no es imagen o fallo de red", async () => {
    stubFetch(async () => new Response("no", { status: 404 }));
    expect(await fetchSafeImageDataUri(URL_OK)).toBeNull();

    const body = await webp();
    stubFetch(async () => imageResponse(body, "text/html"));
    expect(await fetchSafeImageDataUri(URL_OK)).toBeNull();

    stubFetch(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await fetchSafeImageDataUri(URL_OK)).toBeNull();
  });

  it("devuelve null si el contenido no se puede decodificar", async () => {
    stubFetch(async () => imageResponse(Buffer.from("no soy una imagen")));
    expect(await fetchSafeImageDataUri(URL_OK)).toBeNull();
  });

  it("rechaza cargas de más de 5 MB, declaradas o no", async () => {
    stubFetch(
      async () =>
        new Response(new Uint8Array(8), {
          headers: {
            "content-type": "image/png",
            "content-length": String(6 * 1024 * 1024),
          },
        })
    );
    expect(await fetchSafeImageDataUri(URL_OK)).toBeNull();

    // Imagen válida seguida de relleno, sin content-length.
    const body = Buffer.concat([await webp(), Buffer.alloc(6 * 1024 * 1024)]);
    stubFetch(async () => imageResponse(body));
    expect(await fetchSafeImageDataUri(URL_OK)).toBeNull();
  });
});
