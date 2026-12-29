import type { BoardItem, MuseBoard, Visual } from './creative-data';

/** Canvas bounds shared between Studio editor, persistence clamping, and PNG export. */
export const CANVAS_WIDTH = 1010;
export const CANVAS_HEIGHT = 755;
export const CANVAS_PAD = 16;

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function itemBox(item: BoardItem): { w: number; h: number } {
  const w = item.width ?? 220;
  const h = item.kind === 'note' ? (item.height ?? 180) : Math.round(w * 1.2);
  return { w, h };
}

export function clampBoardItem(item: BoardItem): BoardItem {
  const { w, h } = itemBox(item);
  return {
    ...item,
    width: w,
    ...(item.kind === 'note' ? { height: h } : {}),
    x: clamp(Number.isFinite(item.x) ? item.x : 40, CANVAS_PAD, Math.max(CANVAS_PAD, CANVAS_WIDTH - CANVAS_PAD - w)),
    y: clamp(Number.isFinite(item.y) ? item.y : 40, CANVAS_PAD, Math.max(CANVAS_PAD, CANVAS_HEIGHT - CANVAS_PAD - h)),
  };
}

export function clampBoard(board: MuseBoard): MuseBoard {
  return {
    ...board,
    items: board.items.map(clampBoardItem),
  };
}

/** Local-only IndexedDB store for uploaded image data URLs so personal libraries
 *  don't exhaust localStorage's ~5 MB cap. Falls back gracefully if blocked.
 */
const DB_NAME = 'muse-assets-v1';
const STORE_NAME = 'images';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open local asset database'));
  });
}

export async function putAsset(id: string, dataUrl: string): Promise<boolean> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function getAsset(id: string): Promise<string | null> {
  try {
    const db = await openDb();
    const value = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return value;
  } catch {
    return null;
  }
}

export async function deleteAsset(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore cleanup errors when storage is restricted.
  }
}

/** Merge stored visuals with bundled seed/archived visuals while preserving uploads. */
export function stripUploadData(visuals: Visual[]): Visual[] {
  return visuals.map((v) =>
    v.origin === 'upload' && v.src.startsWith('data:')
      ? { ...v, src: `idb:${v.id}` }
      : v
  );
}
