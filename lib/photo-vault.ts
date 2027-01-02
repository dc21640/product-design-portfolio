// Images live in the user's browser, not on the portfolio host. IndexedDB is
// better suited to original-resolution image blobs than localStorage.
// v2 adds a separate 'thumbs' store so 500-photo grids never decode full-res originals.
const DB = 'exposure-photo-vault-v1';
const DB_VERSION = 2;
const STORE_IMAGES = 'images';
const STORE_THUMBS = 'thumbs';

export function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name: string }).name) : '';
  const msg = 'message' in err ? String((err as { message: string }).message) : '';
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || /quota/i.test(msg);
}

function openVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('This browser does not support local image storage.'));
    }
    const request = indexedDB.open(DB, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_IMAGES)) db.createObjectStore(STORE_IMAGES);
      if (!db.objectStoreNames.contains(STORE_THUMBS)) db.createObjectStore(STORE_THUMBS);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local image storage.'));
  });
}

async function transact<T>(
  storeName: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore, success: (result: T) => void) => void
): Promise<T> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let output: T;
    action(store, (v) => {
      output = v;
    });
    tx.oncomplete = () => {
      db.close();
      resolve(output);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Image storage error.'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error ?? new Error('Image storage aborted.'));
    };
  });
}

export async function putPhoto(id: string, blob: Blob): Promise<void> {
  return transact<void>(STORE_IMAGES, 'readwrite', (store, done) => {
    store.put(blob, id);
    done();
  });
}

export async function getPhoto(id: string): Promise<Blob | null> {
  return transact<Blob | null>(STORE_IMAGES, 'readonly', (store, done) => {
    const req = store.get(id);
    req.onsuccess = () => done((req.result as Blob | undefined) ?? null);
  });
}

export async function deletePhoto(id: string): Promise<void> {
  await transact<void>(STORE_IMAGES, 'readwrite', (store, done) => {
    store.delete(id);
    done();
  });
  await transact<void>(STORE_THUMBS, 'readwrite', (store, done) => {
    store.delete(id);
    done();
  }).catch(() => {});
}

export async function putThumb(id: string, blob: Blob): Promise<void> {
  return transact<void>(STORE_THUMBS, 'readwrite', (store, done) => {
    store.put(blob, id);
    done();
  });
}

export async function getThumb(id: string): Promise<Blob | null> {
  return transact<Blob | null>(STORE_THUMBS, 'readonly', (store, done) => {
    const req = store.get(id);
    req.onsuccess = () => done((req.result as Blob | undefined) ?? null);
  }).catch(() => null);
}

/** Batch write multiple originals + thumbnails in one IndexedDB transaction for fast 500-photo import. */
export async function putPhotoBatch(
  entries: { id: string; original: Blob; thumb?: Blob | null }[]
): Promise<void> {
  if (!entries.length) return;
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_IMAGES, STORE_THUMBS], 'readwrite');
    const images = tx.objectStore(STORE_IMAGES);
    const thumbs = tx.objectStore(STORE_THUMBS);
    for (const entry of entries) {
      images.put(entry.original, entry.id);
      if (entry.thumb) thumbs.put(entry.thumb, entry.id);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Image storage error.'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error ?? new Error('Image storage aborted.'));
    };
  });
}
