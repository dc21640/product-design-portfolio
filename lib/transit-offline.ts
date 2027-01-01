import type { NetworkResponse } from './gtfs-public';

const DB_NAME = 'transitflow-cache-v1';
const STORE = 'snapshots';
const KEY = 'network';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveNetworkSnapshot(network: NetworkResponse): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(network, KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Non-fatal if browser blocks storage (e.g. private browsing quota)
  }
}

export async function loadNetworkSnapshot(): Promise<NetworkResponse | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openDb();
    const res = await new Promise<NetworkResponse | null>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const get = tx.objectStore(STORE).get(KEY);
      get.onsuccess = () => resolve((get.result as NetworkResponse | undefined) ?? null);
      get.onerror = () => reject(get.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}
