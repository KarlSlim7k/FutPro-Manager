/**
 * Lo capturado en cancha sin señal, guardado en este dispositivo (IndexedDB)
 * hasta que el servidor confirme que lo guardó.
 */

type QueuedBase = {
  key: string;
  /** Cambia en cada guardado: evita borrar una captura más nueva que la enviada. */
  version: string;
  /** Quien lo capturó. En un teléfono compartido, otra cuenta no debe subirlo. */
  userId: string;
  leagueSlug: string;
  matchId: string;
  matchLabel: string;
  summary: string;
  createdAt: string;
  /** Motivo por el que el servidor no lo aceptó; no se reenvía solo. */
  rejection: string | null;
};

export type QueuedEvent = QueuedBase & {
  kind: "event";
  values: {
    team_id: string;
    player_id: string;
    event_type: string;
    minute: string;
    notes: string;
  };
};

export type QueuedScore = QueuedBase & {
  kind: "score";
  homeScore: number;
  awayScore: number;
  /** Cómo estaba el partido en pantalla al capturar. */
  seenBefore: { homeScore: number; awayScore: number; status: string };
};

export type QueuedItem = QueuedEvent | QueuedScore;

type NewItem<T extends QueuedItem> = Omit<T, "key" | "version" | "createdAt" | "rejection" | "kind">;

const DB_NAME = "futpro_offline_queue";
const STORE = "items";
const CHANGE_EVENT = "futpro:offline-queue";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB no disponible en este entorno."));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Resuelve cuando la transacción termina: solo entonces el dato está en disco. */
async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T> | void
): Promise<T | undefined> {
  const db = await openDb();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = run(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request ? request.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function put(item: QueuedItem) {
  await withStore("readwrite", (store) => store.put(item));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** `id` será el id del evento en el servidor: reenviarlo no lo duplica. */
export async function queueEvent(id: string, event: NewItem<QueuedEvent>): Promise<void> {
  await put({
    ...event,
    kind: "event",
    key: id,
    version: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    rejection: null,
  });
}

/** Solo hay un resultado pendiente por partido: el último sustituye al anterior. */
export async function queueScore(score: NewItem<QueuedScore>): Promise<void> {
  await put({
    ...score,
    kind: "score",
    key: `score:${score.userId}:${score.matchId}`,
    version: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    rejection: null,
  });
}

export async function getQueue(userId: string): Promise<QueuedItem[]> {
  const all = await withStore<QueuedItem[]>("readonly", (store) => store.getAll());
  return (all ?? [])
    .filter((item) => item.userId === userId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Aplica el cambio solo si la captura sigue siendo la misma que se leyó. */
async function updateIfSame(
  item: QueuedItem,
  change: (store: IDBObjectStore, current: QueuedItem) => void
) {
  await withStore("readwrite", (store) => {
    const request = store.get(item.key);
    request.onsuccess = () => {
      const current = request.result as QueuedItem | undefined;
      if (current?.version === item.version) change(store, current);
    };
  });
}

export async function removeFromQueue(item: QueuedItem): Promise<void> {
  await updateIfSame(item, (store, current) => store.delete(current.key));
}

export async function markRejected(item: QueuedItem, reason: string): Promise<void> {
  await updateIfSame(item, (store, current) => store.put({ ...current, rejection: reason }));
}

export function subscribeToQueue(notify: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, notify);
  return () => window.removeEventListener(CHANGE_EVENT, notify);
}
