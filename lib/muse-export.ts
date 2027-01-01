import type { BoardItem, MuseBoard, Visual } from './creative-data';
import { CANVAS_HEIGHT, CANVAS_WIDTH, clampBoard, itemBox, normalizeRotation } from './muse-storage';

/** Create a standalone, high-resolution PNG (2020x1510, 2x) that mirrors the Studio canvas
 *  exactly — including item rotations, exact layer order, object-fit contain framing,
 *  caption typography, ellipsis truncation, note colors, and subtle dot grid.
 */
function truncateLine(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 0 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
) {
  const paragraphs = text.split(/\n/);
  let lines = 0;
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines++;
      y += lineHeight;
      if (lines >= maxLines) return;
      continue;
    }
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        lines++;
        if (lines >= maxLines) return;
        y += lineHeight;
        line = word;
      } else {
        line = next;
      }
    }
    if (line && lines < maxLines) {
      ctx.fillText(line, x, y);
      lines++;
      y += lineHeight;
      if (lines >= maxLines) return;
    }
  }
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = src;
  });
}

function drawFit(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

export async function makeBoardPng(board: MuseBoard, visuals: Visual[]): Promise<Blob> {
  const canvas = document.createElement('canvas');
  const ratio = 2;
  canvas.width = CANVAS_WIDTH * ratio;
  canvas.height = CANVAS_HEIGHT * ratio;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas export is not available in this browser.');

  ctx.scale(ratio, ratio);
  ctx.fillStyle = '#f0eae0';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#c5b8a5';
  for (let y = 12; y < CANVAS_HEIGHT; y += 24) {
    for (let x = 12; x < CANVAS_WIDTH; x += 24) {
      ctx.fillRect(x, y, 1.4, 1.4);
    }
  }

  const imageById = new Map(visuals.map((v) => [v.id, v]));
  const imageCache = new Map<string, HTMLImageElement | null>();
  const missing: string[] = [];

  for (const item of board.items) {
    const { w, h } = itemBox(item);
    const x = item.x;
    const y = item.y;
    const rot = ((item.rotation ?? 0) * Math.PI) / 180;
    const cx = x + w / 2;
    const cy = y + h / 2;

    ctx.save();
    if (rot !== 0) {
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.translate(-cx, -cy);
    }

    // Drop shadow matching DOM .muse-canvas-item
    ctx.save();
    ctx.shadowColor = 'rgba(69, 50, 28, 0.12)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;

    if (item.kind === 'visual') {
      ctx.fillStyle = '#fffdf9';
      ctx.fillRect(x, y, w, h);
      ctx.restore();

      ctx.strokeStyle = '#d8ccbe';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

      // Inner content matches padding: 8px, border: 1px, caption height: 22px
      const ix = x + 9;
      const iy = y + 9;
      const iw = Math.max(10, w - 18);
      const ih = Math.max(10, h - 40);

      const visual = imageById.get(item.visualId);
      ctx.save();
      ctx.beginPath();
      ctx.rect(ix, iy, iw, ih);
      ctx.clip();
      if (visual && visual.src && !visual.src.startsWith('idb:')) {
        let img = imageCache.get(visual.src);
        if (img === undefined) {
          try {
            img = await loadImage(visual.src);
          } catch {
            img = null;
          }
          imageCache.set(visual.src, img);
        }
        if (img) {
          drawFit(ctx, img, ix, iy, iw, ih);
        } else {
          missing.push(visual.title);
          ctx.fillStyle = '#ece2d4';
          ctx.fillRect(ix, iy, iw, ih);
        }
      } else {
        missing.push(visual?.title ?? 'Unavailable image');
        ctx.fillStyle = '#ece2d4';
        ctx.fillRect(ix, iy, iw, ih);
      }
      ctx.restore();

      ctx.fillStyle = '#45382d';
      ctx.font = '500 12px -apple-system, BlinkMacSystemFont, Arial, sans-serif';
      const label = truncateLine(ctx, visual?.title ?? 'Unavailable image', iw);
      ctx.fillText(label, ix, y + h - 12);
    } else {
      const fills = { yellow: '#f6e8b5', pink: '#f3d5c9', blue: '#d3e6e8' } as const;
      ctx.fillStyle = fills[item.color] ?? fills.yellow;
      ctx.fillRect(x, y, w, h);
      ctx.restore();

      ctx.strokeStyle = '#d8ccbe';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

      ctx.fillStyle = '#2f261f';
      const fontSize = h < 100 ? 12 : 18;
      const lineHeight = Math.round(fontSize * 1.4);
      ctx.font = `${fontSize}px Georgia, serif`;
      const maxLines = Math.max(1, Math.floor((h - 32) / lineHeight));
      wrap(ctx, item.text, x + 16, y + 16 + fontSize, w - 32, lineHeight, maxLines);
    }

    ctx.restore();
  }

  if (missing.length && missing.length === board.items.filter((i) => i.kind === 'visual').length) {
    throw new Error('Images could not be loaded for export. Check your saved references and try again.');
  }

  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the board as PNG.'))),
        'image/png'
      );
    } catch {
      reject(new Error('Browser security blocked PNG export for one of the images.'));
    }
  });
}

export type MuseImportPayload = {
  version: number;
  product: 'Muse';
  exportedAt: string;
  board: MuseBoard;
  visuals: Visual[];
};

export type MuseImportResult =
  | { ok: true; board: MuseBoard; visuals: Visual[]; warning?: string }
  | { ok: false; error: string };

const VALID_COLORS = new Set(['yellow', 'pink', 'blue']);
const VALID_CATEGORIES = new Set(['Photography', 'Typography', 'Textures', 'Form']);

const safeId = (prefix: string) =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? `${prefix}-${crypto.randomUUID()}`
    : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** Validate and normalize a Muse board JSON export for safe restoration. */
export function parseMuseBoardImport(rawText: string, knownVisualIds: Set<string>): MuseImportResult {
  let data: unknown;
  try {
    data = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'That file is not valid JSON. Choose a Muse board export (.json).' };
  }
  if (!data || typeof data !== 'object') {
    return { ok: false, error: 'This JSON file does not contain a Muse board.' };
  }
  const obj = data as Record<string, unknown>;
  if (obj.product !== 'Muse' || !obj.board || typeof obj.board !== 'object') {
    return { ok: false, error: 'Unrecognized format. Only Muse editable board exports can be imported.' };
  }
  if (obj.version !== undefined && (typeof obj.version !== 'number' || obj.version > 2)) {
    return { ok: false, error: 'This board was exported from an unsupported Muse version.' };
  }

  const rawBoard = obj.board as Record<string, unknown>;
  if (typeof rawBoard.name !== 'string' || !rawBoard.name.trim()) {
    return { ok: false, error: 'The imported board is missing a valid name.' };
  }
  if (!Array.isArray(rawBoard.items)) {
    return { ok: false, error: 'The imported board is missing its items list.' };
  }

  const importedVisuals: Visual[] = [];
  const visualIdMap = new Map<string, string>();
  let skippedVisuals = 0;

  if (Array.isArray(obj.visuals)) {
    for (const rawV of obj.visuals) {
      if (!rawV || typeof rawV !== 'object') continue;
      const v = rawV as Record<string, unknown>;
      if (typeof v.id !== 'string' || typeof v.title !== 'string' || typeof v.src !== 'string') continue;
      const safeSrc = v.src.startsWith('data:image/') || v.src.startsWith('/') ? v.src : '';
      if (!safeSrc) continue;
      const cat = typeof v.category === 'string' && VALID_CATEGORIES.has(v.category)
        ? (v.category as Visual['category'])
        : 'Photography';
      if (knownVisualIds.has(v.id)) {
        visualIdMap.set(v.id, v.id);
      } else {
        const nextId = v.origin === 'upload' ? safeId('upload') : v.id;
        visualIdMap.set(v.id, nextId);
        importedVisuals.push({
          id: nextId,
          title: v.title.trim().slice(0, 60) || 'Imported visual',
          src: safeSrc,
          category: cat,
          tags: Array.isArray(v.tags) ? v.tags.filter((t): t is string => typeof t === 'string').slice(0, 8) : ['imported'],
          origin: v.origin === 'upload' ? 'upload' : 'sample',
          credit: typeof v.credit === 'string' ? v.credit.slice(0, 120) : 'Imported board reference',
          ...(typeof v.width === 'number' && v.width > 0 ? { width: v.width } : {}),
          ...(typeof v.height === 'number' && v.height > 0 ? { height: v.height } : {}),
        });
      }
    }
  }

  const items: BoardItem[] = [];
  for (const rawIt of rawBoard.items.slice(0, 100)) {
    if (!rawIt || typeof rawIt !== 'object') continue;
    const it = rawIt as Record<string, unknown>;
    const x = typeof it.x === 'number' ? it.x : 48;
    const y = typeof it.y === 'number' ? it.y : 48;
    const width = typeof it.width === 'number' && Number.isFinite(it.width) ? Math.max(58, Math.min(380, it.width)) : 220;
    const rotation = typeof it.rotation === 'number' ? normalizeRotation(it.rotation) : 0;

    if (it.kind === 'visual' && typeof it.visualId === 'string') {
      const mapped = visualIdMap.get(it.visualId) ?? (knownVisualIds.has(it.visualId) ? it.visualId : null);
      if (!mapped) {
        skippedVisuals++;
        continue;
      }
      items.push({ id: safeId('item'), kind: 'visual', visualId: mapped, x, y, width, rotation });
    } else if (it.kind === 'note' && typeof it.text === 'string') {
      const color = typeof it.color === 'string' && VALID_COLORS.has(it.color)
        ? (it.color as 'yellow' | 'pink' | 'blue')
        : 'yellow';
      const height = typeof it.height === 'number' && Number.isFinite(it.height) ? Math.max(60, Math.min(360, it.height)) : 180;
      items.push({ id: safeId('note'), kind: 'note', text: it.text.slice(0, 240), color, x, y, width, height, rotation });
    }
  }

  const now = Date.now();
  const board = clampBoard({
    id: safeId('board'),
    name: rawBoard.name.trim().slice(0, 48),
    description: typeof rawBoard.description === 'string' ? rawBoard.description.trim().slice(0, 140) : '',
    createdAt: typeof rawBoard.createdAt === 'number' ? rawBoard.createdAt : now,
    updatedAt: now,
    items,
  });

  const warning =
    skippedVisuals > 0
      ? `${skippedVisuals} image reference${skippedVisuals > 1 ? 's were' : ' was'} missing from the file and skipped.`
      : undefined;

  return { ok: true, board, visuals: importedVisuals, warning };
}
