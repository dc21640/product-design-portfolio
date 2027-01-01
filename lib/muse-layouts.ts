import type { BoardItem } from './creative-data';
import { CANVAS_HEIGHT, CANVAS_PAD, CANVAS_WIDTH, clampBoardItem } from './muse-storage';

export type AutoLayoutKind = 'grid' | 'editorial' | 'collage';

const USABLE_W = CANVAS_WIDTH - CANVAS_PAD * 2;
const USABLE_H = CANVAS_HEIGHT - CANVAS_PAD * 2;

function layoutGrid(items: BoardItem[]): BoardItem[] {
  const n = items.length;
  if (!n) return items;
  const aspect = USABLE_W / USABLE_H;
  const cols = Math.max(1, Math.min(n, Math.ceil(Math.sqrt(n * aspect * 1.15))));
  const rows = Math.ceil(n / cols);
  const gap = n > 24 ? 8 : n > 12 ? 12 : 18;
  const cellW = (USABLE_W - gap * (cols - 1)) / cols;
  const cellH = (USABLE_H - gap * (rows - 1)) / rows;
  const itemW = Math.max(58, Math.floor(Math.min(cellW, cellH / 1.2, 260)));
  const itemH = Math.round(itemW * 1.2);
  const totalGridW = cols * itemW + (cols - 1) * gap;
  const totalGridH = rows * itemH + (rows - 1) * gap;
  const startX = CANVAS_PAD + Math.max(0, Math.round((USABLE_W - totalGridW) / 2));
  const startY = CANVAS_PAD + Math.max(0, Math.round((USABLE_H - totalGridH) / 2));

  return items.map((it, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (itemW + gap);
    const y = startY + row * (itemH + gap);
    return clampBoardItem({
      ...it,
      x: Math.round(x),
      y: Math.round(y),
      width: itemW,
      ...(it.kind === 'note' ? { height: Math.max(60, Math.min(itemH, Math.round(itemW * 0.92))) } : {}),
      rotation: 0,
    });
  });
}

function layoutEditorial(items: BoardItem[]): BoardItem[] {
  const n = items.length;
  if (n <= 2) return layoutGrid(items);
  if (n > 14) {
    // For very large boards (15–50+), feature 1 hero frame on the left and a dense clean gallery on the right.
    const [hero, ...rest] = items;
    const heroW = 280;
    const heroH = Math.round(heroW * 1.2);
    const rightX = CANVAS_PAD + heroW + 24;
    const rightW = CANVAS_WIDTH - CANVAS_PAD - rightX;
    const cols = Math.max(2, Math.ceil(Math.sqrt(rest.length * (rightW / USABLE_H) * 1.15)));
    const rows = Math.ceil(rest.length / cols);
    const gap = 8;
    const cellW = (rightW - gap * (cols - 1)) / cols;
    const cellH = (USABLE_H - gap * (rows - 1)) / rows;
    const subW = Math.max(58, Math.floor(Math.min(cellW, cellH / 1.2, 160)));
    const subH = Math.round(subW * 1.2);
    const placedHero = clampBoardItem({
      ...hero,
      x: CANVAS_PAD + 10,
      y: Math.round((CANVAS_HEIGHT - heroH) / 2),
      width: heroW,
      ...(hero.kind === 'note' ? { height: 240 } : {}),
      rotation: 0,
    });
    const placedRest = rest.map((it, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      return clampBoardItem({
        ...it,
        x: Math.round(rightX + col * (subW + gap)),
        y: Math.round(CANVAS_PAD + row * (subH + gap)),
        width: subW,
        ...(it.kind === 'note' ? { height: Math.max(60, subH) } : {}),
        rotation: 0,
      });
    });
    return [placedHero, ...placedRest];
  }

  // Classic editorial spread: strong hero on the left, curated column(s) of smaller studies on the right
  const [hero, ...rest] = items;
  const heroW = Math.min(340, Math.round(USABLE_W * 0.36));
  const heroH = Math.round(heroW * 1.2);
  const placedHero = clampBoardItem({
    ...hero,
    x: CANVAS_PAD + 14,
    y: Math.round((CANVAS_HEIGHT - heroH) / 2),
    width: heroW,
    ...(hero.kind === 'note' ? { height: 240 } : {}),
    rotation: 0,
  });

  const rightStartX = CANVAS_PAD + heroW + 44;
  const rightW = CANVAS_WIDTH - CANVAS_PAD - rightStartX;
  const cols = rest.length <= 3 ? rest.length : rest.length <= 6 ? 2 : 3;
  const rows = Math.ceil(rest.length / cols);
  const gap = 18;
  const cellW = (rightW - gap * (cols - 1)) / cols;
  const cellH = (USABLE_H - gap * (rows - 1)) / rows;
  const subW = Math.max(100, Math.floor(Math.min(cellW, cellH / 1.2, 230)));
  const subH = Math.round(subW * 1.2);
  const gridH = rows * subH + (rows - 1) * gap;
  const startY = CANVAS_PAD + Math.max(0, Math.round((USABLE_H - gridH) / 2));

  const placedRest = rest.map((it, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const stagger = col % 2 === 1 && rows > 1 ? 10 : 0;
    return clampBoardItem({
      ...it,
      x: Math.round(rightStartX + col * (subW + gap)),
      y: Math.round(startY + row * (subH + gap) + stagger),
      width: subW,
      ...(it.kind === 'note' ? { height: Math.max(120, Math.min(180, subH)) } : {}),
      rotation: 0,
    });
  });

  return [placedHero, ...placedRest];
}

function layoutCollage(items: BoardItem[]): BoardItem[] {
  const n = items.length;
  if (!n) return items;
  const angles = [-4.5, 3, -2, 5, -3.5, 2.5, -5, 4];
  const base = layoutGrid(items);

  return base.map((it, i) => {
    // Deterministic gentle organic jitter + magazine rotation
    const hash = Math.sin((i + 1) * 12.9898) * 43758.5453;
    const frac = hash - Math.floor(hash);
    const jitter = n > 20 ? 10 : 22;
    const dx = Math.round((frac - 0.5) * jitter * 2);
    const dy = Math.round(((Math.sin((i + 3) * 7.3) + 1) / 2 - 0.5) * jitter * 2);
    const boost = n <= 10 ? (i % 3 === 0 ? 1.1 : 0.96) : 1.06;
    const nextW = Math.round(Math.min(300, Math.max(60, (it.width ?? 220) * boost)));
    const rotation = angles[i % angles.length];
    return clampBoardItem({
      ...it,
      x: it.x + dx,
      y: it.y + dy,
      width: nextW,
      rotation,
    });
  });
}

export function applyAutoLayout(kind: AutoLayoutKind, items: BoardItem[]): BoardItem[] {
  if (kind === 'editorial') return layoutEditorial(items);
  if (kind === 'collage') return layoutCollage(items);
  return layoutGrid(items);
}
