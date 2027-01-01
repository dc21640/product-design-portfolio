'use client';

import {
  createSeedState,
  DEMO_CONTRIBUTORS,
  getContributor,
  type RollAlbum,
  type RollPhoto,
  type RollRecapLayout,
  type RollState,
} from '@/lib/roll-types';

export const ROLL_STORAGE_KEY = 'roll-demo-state-v1';
const DB_NAME = 'roll-photo-vault-v1';
const STORE_NAME = 'blobs';
export const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_IMAGE_BYTES = 18 * 1024 * 1024; // 18 MB per file safety cap

function openVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('This browser does not support IndexedDB local photo storage.'));
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open ROLL photo storage.'));
  });
}

async function runTx<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore, done: (value: T) => void) => void,
): Promise<T> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    let result: T;
    fn(store, (value) => {
      result = value;
    });
    tx.oncomplete = () => {
      db.close();
      resolve(result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('ROLL photo storage error.'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error ?? new Error('ROLL photo storage transaction aborted.'));
    };
  });
}

export async function putRollBlob(id: string, blob: Blob): Promise<void> {
  return runTx<void>('readwrite', (store, done) => {
    store.put(blob, id);
    done();
  });
}

export async function getRollBlob(id: string): Promise<Blob | null> {
  return runTx<Blob | null>('readonly', (store, done) => {
    const req = store.get(id);
    req.onsuccess = () => done((req.result as Blob | undefined) ?? null);
  });
}

export async function deleteRollBlob(id: string): Promise<void> {
  return runTx<void>('readwrite', (store, done) => {
    store.delete(id);
    done();
  });
}

export async function clearAllRollBlobs(): Promise<void> {
  return runTx<void>('readwrite', (store, done) => {
    store.clear();
    done();
  });
}

function isValidContributorId(value: unknown): value is RollState['activeContributorId'] {
  return typeof value === 'string' && DEMO_CONTRIBUTORS.some((c) => c.id === value);
}

export function loadRollState(): { state: RollState; recovered: boolean } {
  if (typeof window === 'undefined') {
    return { state: createSeedState(), recovered: false };
  }
  try {
    const raw = window.localStorage.getItem(ROLL_STORAGE_KEY);
    if (!raw) return { state: createSeedState(), recovered: false };
    const parsed = JSON.parse(raw) as Partial<RollState>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.albums) ||
      !Array.isArray(parsed.photos)
    ) {
      return { state: createSeedState(), recovered: true };
    }
    const albums = parsed.albums.filter(
      (a): a is RollAlbum =>
        Boolean(a) &&
        typeof a.id === 'string' &&
        typeof a.title === 'string' &&
        typeof a.coverSrc === 'string',
    );
    const photos = parsed.photos.filter(
      (p): p is RollPhoto =>
        Boolean(p) &&
        typeof p.id === 'string' &&
        typeof p.albumId === 'string' &&
        typeof p.name === 'string' &&
        Array.isArray(p.favoritedBy),
    );
    const activity = Array.isArray(parsed.activity) ? parsed.activity.slice(0, 60) : [];
    const activeContributorId = isValidContributorId(parsed.activeContributorId)
      ? parsed.activeContributorId
      : 'daven';
    return {
      state: { version: 1, activeContributorId, albums, photos, activity },
      recovered: false,
    };
  } catch {
    return { state: createSeedState(), recovered: true };
  }
}

export function saveRollState(state: RollState): { ok: boolean; error?: string } {
  if (typeof window === 'undefined') return { ok: true };
  try {
    window.localStorage.setItem(ROLL_STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof Error &&
      (err.name === 'QuotaExceededError' || /quota|storage.*full/i.test(err.message));
    const message = isQuota
      ? 'Browser storage is full. Remove a few imported photos or delete an old album to free space.'
      : err instanceof Error
        ? err.message
        : 'Browser storage is unavailable or full.';
    return {
      ok: false,
      error: isQuota
        ? message
        : `Could not save locally (${message}). Changes stay in memory for this session only.`,
    };
  }
}

export function makeUniqueFilename(name: string, existingNames: Set<string>): string {
  if (!existingNames.has(name)) return name;
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  let n = 2;
  while (existingNames.has(`${base} (${n})${ext}`)) n += 1;
  return `${base} (${n})${ext}`;
}

export function validateRollFile(file: File): string | null {
  if (!ACCEPTED_TYPES.has(file.type)) {
    return `"${file.name}" is unsupported (${file.type || 'unknown type'}). Use JPEG, PNG, or WebP.`;
  }
  if (file.size === 0) {
    return `"${file.name}" is empty (0 bytes) and could not be imported.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `"${file.name}" exceeds the 18 MB local-demo limit.`;
  }
  return null;
}

export async function readImageMetaAndThumb(
  file: File,
): Promise<{ width: number; height: number; thumb?: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not decode "${file.name}".`));
      el.src = objectUrl;
    });
    const width = img.naturalWidth || img.width || 1;
    const height = img.naturalHeight || img.height || 1;
    const maxEdge = 480;
    const scale = Math.min(1, maxEdge / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const thumb = canvas.toDataURL('image/jpeg', 0.78);
      return { width, height, thumb };
    }
    return { width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const ir = iw / ih;
  const dr = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (ir > dr) {
    sw = ih * dr;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / dr;
    sy = (ih - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export type RollRecapFormat = 'story' | 'post';

export async function renderRecapPng(args: {
  album: RollAlbum;
  title: string;
  subtitle: string;
  layout: RollRecapLayout;
  format?: RollRecapFormat;
  photos: RollPhoto[];
  resolveSrc: (photo: RollPhoto) => Promise<string | null>;
}): Promise<Blob> {
  if (args.photos.length === 0) {
    throw new Error('Select at least one photo before exporting a recap.');
  }
  const isStory = (args.format ?? 'story') === 'story';
  const W = 1080;
  const H = isStory ? 1920 : 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas export is not supported in this browser.');

  // Background with subtle darkroom radial glow
  ctx.fillStyle = '#121110';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, H * 0.16, 40, W / 2, H * 0.16, 620);
  glow.addColorStop(0, 'rgba(233, 161, 107, 0.22)');
  glow.addColorStop(1, 'rgba(18, 17, 16, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Subtle top bar accent
  ctx.fillStyle = '#e9a16b';
  ctx.fillRect(72, isStory ? 116 : 68, 52, 5);

  ctx.fillStyle = '#e9a16b';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(isStory ? 'ROLL. · SHARED STORY' : 'ROLL. · SHARED RECAP', 72, isStory ? 166 : 114);

  ctx.fillStyle = '#f5efe6';
  ctx.font = `700 ${isStory ? 78 : 64}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(args.title.slice(0, 24) || args.album.title, 72, isStory ? 260 : 192);

  ctx.fillStyle = '#b4a99a';
  ctx.font = '400 28px system-ui, -apple-system, sans-serif';
  ctx.fillText((args.subtitle || `${args.album.eventDate}`).slice(0, 52), 72, isStory ? 312 : 236);

  const selected = args.photos.slice(0, 4);
  const loaded: { img: HTMLImageElement; photo: RollPhoto }[] = [];
  for (const photo of selected) {
    const src = await args.resolveSrc(photo);
    if (!src) continue;
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image load failed'));
        el.src = src;
      });
      loaded.push({ img, photo });
    } catch {
      // Skip undecodable item gracefully
    }
  }
  if (loaded.length === 0) {
    throw new Error('Could not load any selected photos for the recap image.');
  }

  const areaX = 72;
  const areaY = isStory ? 378 : 286;
  const areaW = W - 144;
  const areaH = isStory ? 1270 : 880;
  const gap = 20;

  if (args.layout === 'editorial' && loaded.length >= 3) {
    const heroH = Math.round(areaH * 0.58);
    const botH = areaH - heroH - gap;
    ctx.save();
    roundRectPath(ctx, areaX, areaY, areaW, heroH, 20);
    ctx.clip();
    drawCover(ctx, loaded[0].img, areaX, areaY, areaW, heroH);
    ctx.restore();

    const sub = loaded.slice(1, 3);
    const colW = (areaW - gap) / sub.length;
    sub.forEach((item, idx) => {
      const x = areaX + idx * (colW + gap);
      const y = areaY + heroH + gap;
      ctx.save();
      roundRectPath(ctx, x, y, colW, botH, 20);
      ctx.clip();
      drawCover(ctx, item.img, x, y, colW, botH);
      ctx.restore();
    });
  } else if (args.layout === 'stack' || loaded.length === 1) {
    const rowH = (areaH - gap * (loaded.length - 1)) / loaded.length;
    loaded.forEach((item, idx) => {
      const y = areaY + idx * (rowH + gap);
      ctx.save();
      roundRectPath(ctx, areaX, y, areaW, rowH, 20);
      ctx.clip();
      drawCover(ctx, item.img, areaX, y, areaW, rowH);
      ctx.restore();
    });
  } else {
    const cols = loaded.length === 2 ? 2 : 2;
    const rows = Math.ceil(loaded.length / cols);
    const cellW = (areaW - gap) / cols;
    const cellH = (areaH - gap * (rows - 1)) / rows;
    loaded.forEach((item, idx) => {
      const c = idx % cols;
      const r = Math.floor(idx / cols);
      const x = areaX + c * (cellW + gap);
      const y = areaY + r * (cellH + gap);
      ctx.save();
      roundRectPath(ctx, x, y, cellW, cellH, 20);
      ctx.clip();
      drawCover(ctx, item.img, x, y, cellW, cellH);
      ctx.restore();
    });
  }

  // Footer with distinct contributor color dots
  const uniqueContributors = Array.from(new Set(loaded.map((l) => l.photo.contributorId))).map((id) =>
    getContributor(id),
  );
  const footerLineY = isStory ? 1712 : 1212;
  ctx.fillStyle = '#2d2925';
  ctx.fillRect(72, footerLineY, areaW, 1);

  let dotX = 82;
  for (const c of uniqueContributors) {
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(dotX, footerLineY + 42, 10, 0, Math.PI * 2);
    ctx.fill();
    dotX += 28;
  }

  ctx.fillStyle = '#f5efe6';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Frames by ${uniqueContributors.map((c) => c.name).join(' · ')}`, dotX + 10, footerLineY + 50);

  ctx.fillStyle = '#b4a99a';
  ctx.font = '400 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${args.album.eventDate || 'Event'} · ${loaded.length} selected · Simulated demo friends · Browser-local`,
    72,
    footerLineY + 90,
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not generate PNG blob.'));
      },
      'image/png',
    );
  });
}
