/** A tiny key-value store on IndexedDB. Everything the app knows lives here. */
const DB = "letterboxd-night";
const TABLE = "kv";

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(TABLE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      opening = null;
      reject(req.error);
    };
  });
  return opening;
}

async function run<T>(mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TABLE, mode);
    const req = act(tx.objectStore(TABLE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const kvGet = <T>(key: string) => run<T | undefined>("readonly", (s) => s.get(key));
export const kvSet = (key: string, value: unknown) => run("readwrite", (s) => s.put(value, key));
export const kvDelete = (key: string) => run("readwrite", (s) => s.delete(key));
