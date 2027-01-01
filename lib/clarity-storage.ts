'use client';

import type { ResearchSource, SourcePage } from './clarity-engine';

const DB_NAME = 'clarity-doc-vault-v1';
const STORE_NAME = 'docs';
const DB_VERSION = 1;

export type StoredDocPayload = {
  id: string;
  body: string;
  pages?: SourcePage[];
  pageCount?: number;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open local document vault.'));
  });
}

export async function saveDocPayload(payload: StoredDocPayload): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(payload);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Could not save document in browser storage.'));
      tx.onabort = () => reject(tx.error || new Error('Browser storage write was aborted (possibly full).'));
    });
  } finally {
    db.close();
  }
}

export async function deleteDocPayload(id: string): Promise<void> {
  try {
    const db = await openDb();
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } finally {
      db.close();
    }
  } catch {
    // Ignore vault cleanup errors when IndexedDB is unavailable.
  }
}

export async function hydrateDocsFromVault(docs: ResearchSource[]): Promise<ResearchSource[]> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    const all = await new Promise<StoredDocPayload[]>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result || []) as StoredDocPayload[]);
      req.onerror = () => reject(req.error || new Error('Failed to read local document vault.'));
    });
    if (!all.length) return docs;
    const byId = new Map(all.map((row) => [row.id, row]));
    return docs.map((doc) => {
      const stored = byId.get(doc.id);
      if (!stored) return doc;
      return {
        ...doc,
        body: stored.body || doc.body,
        pages: stored.pages && stored.pages.length > 0 ? stored.pages : doc.pages,
        pageCount: stored.pageCount ?? doc.pageCount ?? stored.pages?.length,
      };
    });
  } catch {
    return docs;
  } finally {
    db?.close();
  }
}

export function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name: string }).name) : '';
  const message = 'message' in err ? String((err as { message: string }).message) : '';
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || /quota/i.test(message);
}
