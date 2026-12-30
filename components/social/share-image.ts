// Descarga y envío de la tarjeta que genera el servidor (las rutas opengraph-image).
// Solo para componentes de cliente.
import { useRef, useState, useSyncExternalStore } from "react";

const DOWNLOAD_ERROR = "No se pudo descargar la imagen. Intenta de nuevo.";
const SHARE_RETRY = "Tarjeta lista. Toca compartir otra vez.";
const FETCH_TIMEOUT_MS = 15_000;

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

/** "Partido Halcones vs Peñón" -> "partido-halcones-vs-penon". */
export function slugifyFilename(value: string): string {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "tarjeta-futpro"
  );
}

/** Ruta de la tarjeta de una página pública. */
export function ogImagePath(pagePath: string): string {
  return `${pagePath.replace(/\/$/, "")}/opengraph-image`;
}

/** Baja la imagen y le pone la extensión que corresponde a lo que envió el servidor. */
export async function fetchImageFile(imageUrl: string, filename: string): Promise<File> {
  const response = await fetch(imageUrl, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`La imagen respondió ${response.status}`);
  const blob = await response.blob();
  const extension = EXTENSIONS[blob.type];
  // Una página de error o de acceso no se guarda como si fuera la tarjeta.
  if (!extension) throw new Error(`La respuesta no es una imagen (${blob.type || "sin tipo"})`);
  const name = filename.replace(/\.(png|jpe?g|webp)$/i, "");
  return new File([blob], `${name}.${extension}`, { type: blob.type });
}

function saveFile(file: File) {
  const href = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = href;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revocar de inmediato cancela la descarga en algunos navegadores.
  window.setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

function canShareImageFiles(): boolean {
  if (typeof navigator.canShare !== "function") return false;
  return navigator.canShare({
    files: [new File(["x"], "tarjeta.png", { type: "image/png" })],
  });
}

const noSubscription = () => () => {};

/** En el servidor y al hidratar es false, así el HTML coincide en ambos lados. */
export function useCanNativeShare(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => typeof navigator.share === "function",
    () => false
  );
}

interface ShareCardRequest {
  title: string;
  url: string;
  text?: string;
  imageUrl?: string;
  filename?: string;
}

export function useShareCard() {
  const [busy, setBusy] = useState<"download" | "share" | null>(null);
  const [message, setMessage] = useState("");
  // Imagen ya descargada cuando el navegador pidió un segundo toque para compartirla.
  const ready = useRef<{ imageUrl: string; file: File } | null>(null);

  async function download(imageUrl: string, filename: string) {
    setBusy("download");
    setMessage("");
    try {
      saveFile(await fetchImageFile(imageUrl, filename));
    } catch {
      setMessage(DOWNLOAD_ERROR);
    } finally {
      setBusy(null);
    }
  }

  /**
   * Abre el menú de compartir del sistema, con la tarjeta adjunta si se puede y
   * si no solo con el enlace. Devuelve false cuando no se pudo abrir.
   */
  async function share({ title, url, text, imageUrl, filename }: ShareCardRequest) {
    if (typeof navigator.share !== "function") return false;
    setBusy("share");
    setMessage("");
    let data: ShareData = { title, text, url };
    let file: File | null = null;
    try {
      if (imageUrl && canShareImageFiles()) {
        try {
          file =
            ready.current?.imageUrl === imageUrl
              ? ready.current.file
              : await fetchImageFile(imageUrl, filename ?? slugifyFilename(title));
          // Varias apps ignoran `url` cuando hay archivo: el enlace va en el texto.
          const withFile = { files: [file], title, text: [text, url].filter(Boolean).join("\n") };
          if (navigator.canShare(withFile)) data = withFile;
        } catch {
          // Sin imagen se comparte el enlace.
        }
      }
      await navigator.share(data);
      ready.current = null;
      return true;
    } catch (error) {
      const name = (error as { name?: string } | null)?.name;
      // Cerrar el menú no es un fallo.
      if (name === "AbortError") return true;
      // La descarga tardó más que el permiso que da el toque.
      if (name === "NotAllowedError" && data.files && file && imageUrl) {
        ready.current = { imageUrl, file };
        setMessage(SHARE_RETRY);
        return true;
      }
      return false;
    } finally {
      setBusy(null);
    }
  }

  return { busy, message, download, share };
}
