/** A tiny key-value store on IndexedDB. Everything the app knows lives here. */
const DB = "letterboxd-night";
const TABLE = "kv";

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(TABLE);
    req.onsuccess = () => {
      // iPhones can drop the connection while the app is in the background. Open a new one next time.
      req.result.onclose = () => {
        opening = null;
      };
      resolve(req.result);
    };
    req.onerror = () => {
      opening = null;
      reject(req.error);
    };
  });
  return opening;
}

async function once<T>(mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TABLE, mode);
    const req = act(tx.objectStore(TABLE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

/** A dropped connection doesn't always say so, hence the second go on a new one. */
async function run<T>(mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  try {
    return await once(mode, act);
  } catch {
    opening = null;
    return once(mode, act);
  }
}

export const kvGet = <T>(key: string) => run<T | undefined>("readonly", (s) => s.get(key));
export const kvSet = (key: string, value: unknown) => run("readwrite", (s) => s.put(value, key));
/** Several at once: all of them are kept, or none. */
export const kvSetAll = (all: Record<string, unknown>) =>
  run("readwrite", (s) => Object.entries(all).map(([key, value]) => s.put(value, key)).at(-1)!);
export const kvDelete = (key: string) => run("readwrite", (s) => s.delete(key));
/**
 * Read and write in one step, so two changes at once, or two tabs, can't undo
 * each other. A change that returns undefined leaves things as they are.
 */
export async function kvUpdate<T>(key: string, change: (now: T | undefined) => T | undefined): Promise<T | undefined> {
  let next: T | undefined;
  await run("readwrite", (s) => {
    const req = s.get(key);
    req.onsuccess = () => {
      next = change(req.result);
      if (next !== undefined) s.put(next, key);
    };
    return req;
  });
  return next;
}
