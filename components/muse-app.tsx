'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BoardItem, MuseBoard, seedBoards, seedVisuals, archivedVisuals, Visual } from '@/lib/creative-data';
import { makeBoardPng, parseMuseBoardImport } from '@/lib/muse-export';
import { applyAutoLayout, type AutoLayoutKind } from '@/lib/muse-layouts';
import { extractPaletteFromSources, type PaletteSwatch } from '@/lib/muse-palette';
import {
  CANVAS_HEIGHT,
  CANVAS_PAD,
  CANVAS_WIDTH,
  clamp,
  clampBoard,
  clampBoardItem,
  deleteAsset,
  getAsset,
  isQuotaError,
  itemBox,
  normalizeRotation,
  putAsset,
  putAssetDetailed,
  stripUploadData,
} from '@/lib/muse-storage';

type View = 'discover' | 'boards' | 'studio';
type SaveState = 'idle' | 'saving' | 'saved' | 'error';
type Dialog =
  | { type: 'save'; visualId: string }
  | { type: 'visual'; visualId: string }
  | { type: 'new-board'; visualId?: string }
  | { type: 'new-note' }
  | { type: 'rename-board'; boardId?: string }
  | null;
type Toast = { message: string; actionLabel?: string; onAction?: () => void; tone?: 'info' | 'error' } | null;
type GuideLine = { axis: 'x' | 'y'; pos: number };
type DragState = {
  mode: 'move' | 'resize' | 'rotate';
  id: string;
  targetIds: string[];
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  originW: number;
  originH: number;
  originRot: number;
  centerClientX: number;
  centerClientY: number;
  startAngle: number;
  origins: Record<string, { x: number; y: number }>;
  snapshot: MuseBoard[];
  moved: boolean;
};

const KEY = 'muse-studio-v1';
const HISTORY_LIMIT = 40;
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const MAX_BATCH_UPLOAD = 60;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const categories = ['All', 'Photography', 'Typography', 'Textures', 'Form'] as const;
const LEGACY_HIDDEN = new Set(['photo-astronaut', 'photo-rocket', 'photo-cat', 'photo-hubble']);

const token = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
  `${count} ${count === 1 ? singular : pluralForm}`;

const formatEdited = (ts?: number) => {
  if (!ts || !Number.isFinite(ts)) return '';
  try {
    return `Edited ${new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(ts)}`;
  } catch {
    return '';
  }
};

const toFile = (text: string, name: string, type: string) => {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

function optimizedDataURL(file: File): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const blobUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw Error('Image processing unavailable');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.78), width: canvas.width, height: canvas.height });
      } catch (e) {
        reject(e);
      } finally {
        URL.revokeObjectURL(blobUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(blobUrl);
      reject(Error('The selected image could not be read.'));
    };
    img.src = blobUrl;
  });
}

function computeSnap(
  id: string,
  targetX: number,
  targetY: number,
  w: number,
  h: number,
  siblings: BoardItem[],
  enabled: boolean
): { x: number; y: number; guides: GuideLine[] } {
  const clampedX = clamp(targetX, CANVAS_PAD, Math.max(CANVAS_PAD, CANVAS_WIDTH - CANVAS_PAD - w));
  const clampedY = clamp(targetY, CANVAS_PAD, Math.max(CANVAS_PAD, CANVAS_HEIGHT - CANVAS_PAD - h));
  if (!enabled) return { x: clampedX, y: clampedY, guides: [] };

  const threshold = 8;
  const xTargets: number[] = [CANVAS_WIDTH / 2];
  const yTargets: number[] = [CANVAS_HEIGHT / 2];

  for (const sib of siblings) {
    if (sib.id === id) continue;
    const sb = itemBox(sib);
    xTargets.push(sib.x, sib.x + sb.w / 2, sib.x + sb.w);
    yTargets.push(sib.y, sib.y + sb.h / 2, sib.y + sb.h);
  }

  let bestDx = threshold + 1;
  let snapX = clampedX;
  let guideX: number | null = null;
  for (const t of xTargets) {
    for (const edge of [0, w / 2, w]) {
      const diff = t - (clampedX + edge);
      if (Math.abs(diff) < Math.abs(bestDx) && Math.abs(diff) <= threshold) {
        bestDx = diff;
        snapX = clamp(clampedX + diff, CANVAS_PAD, CANVAS_WIDTH - CANVAS_PAD - w);
        guideX = t;
      }
    }
  }

  let bestDy = threshold + 1;
  let snapY = clampedY;
  let guideY: number | null = null;
  for (const t of yTargets) {
    for (const edge of [0, h / 2, h]) {
      const diff = t - (clampedY + edge);
      if (Math.abs(diff) < Math.abs(bestDy) && Math.abs(diff) <= threshold) {
        bestDy = diff;
        snapY = clamp(clampedY + diff, CANVAS_PAD, CANVAS_HEIGHT - CANVAS_PAD - h);
        guideY = t;
      }
    }
  }

  const guides: GuideLine[] = [];
  if (guideX !== null) guides.push({ axis: 'x', pos: guideX });
  if (guideY !== null) guides.push({ axis: 'y', pos: guideY });
  return { x: snapX, y: snapY, guides };
}

export function MuseApp() {
  const [view, setView] = useState<View>('discover');
  const [visuals, setVisuals] = useState<Visual[]>(seedVisuals);
  const [boards, rawSetBoards] = useState<MuseBoard[]>(seedBoards);
  const [history, setHistory] = useState<{ past: MuseBoard[][]; future: MuseBoard[][] }>({ past: [], future: [] });
  const [zoom, setZoom] = useState(1);
  const [panning, setPanning] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [guides, setGuides] = useState<GuideLine[]>([]);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [boardId, setBoardId] = useState(seedBoards[0].id);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selected = selectedIds.at(-1) ?? null;
  const setSelected = useCallback((id: string | null) => {
    setSelectedIds(id ? [id] : []);
  }, []);
  const [palette, setPalette] = useState<PaletteSwatch[]>([]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [importProgress, setImportProgress] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [boardName, setBoardName] = useState('');
  const [boardDescription, setBoardDescription] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteColor, setNoteColor] = useState<'yellow' | 'pink' | 'blue'>('yellow');
  const [toast, setToast] = useState<Toast>(null);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [dropActive, setDropActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [brokenIds, setBrokenIds] = useState<Set<string>>(() => new Set());
  const [dragState, setDragState] = useState<DragState | null>(null);

  const boardsRef = useRef(boards);
  boardsRef.current = boards;
  const noteTypingRef = useRef<{ itemId: string; at: number } | null>(null);
  const panStart = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const jsonImportRef = useRef<HTMLInputElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const boardMenuRef = useRef<HTMLDetailsElement>(null);
  const hasAutoFittedRef = useRef(false);

  const notify = useCallback((message: string, opts?: { actionLabel?: string; onAction?: () => void; tone?: 'info' | 'error' }) => {
    setToast({ message, ...opts });
  }, []);

  const markBroken = useCallback((id: string) => {
    setBrokenIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const setBoards = useCallback((change: React.SetStateAction<MuseBoard[]>, recordHistory = true) => {
    const prev = boardsRef.current;
    const next = typeof change === 'function' ? change(prev) : change;
    if (recordHistory) {
      setHistory((h) => ({ past: [...h.past.slice(-(HISTORY_LIMIT - 1)), prev], future: [] }));
    }
    boardsRef.current = next;
    rawSetBoards(next);
  }, []);

  const touchBoard = (b: MuseBoard): MuseBoard => ({ ...b, updatedAt: Date.now() });

  const undo = useCallback(() => {
    noteTypingRef.current = null;
    setHistory((h) => {
      const prev = h.past.at(-1);
      if (!prev) return h;
      const current = boardsRef.current;
      boardsRef.current = prev;
      rawSetBoards(prev);
      setSelectedIds((ids) => {
        const active = prev.find((b) => b.id === boardId) ?? prev[0];
        const valid = new Set(active?.items.map((it) => it.id) ?? []);
        return ids.filter((id) => valid.has(id));
      });
      return { past: h.past.slice(0, -1), future: [current, ...h.future.slice(0, HISTORY_LIMIT - 1)] };
    });
  }, [boardId]);

  const redo = useCallback(() => {
    noteTypingRef.current = null;
    setHistory((h) => {
      const next = h.future[0];
      if (!next) return h;
      const current = boardsRef.current;
      boardsRef.current = next;
      rawSetBoards(next);
      setSelectedIds((ids) => {
        const active = next.find((b) => b.id === boardId) ?? next[0];
        const valid = new Set(active?.items.map((it) => it.id) ?? []);
        return ids.filter((id) => valid.has(id));
      });
      return { past: [...h.past.slice(-(HISTORY_LIMIT - 1)), current], future: h.future.slice(1) };
    });
  }, [boardId]);

  const fitCanvas = useCallback(() => {
    const width = scroller.current?.clientWidth ?? CANVAS_WIDTH;
    const fitted = clamp((width - 32) / CANVAS_WIDTH, 0.28, 1);
    setZoom(Number(fitted.toFixed(2)));
    scroller.current?.scrollTo({ left: 0, top: 0 });
  }, []);

  const board = boards.find((b) => b.id === boardId) ?? boards[0];
  const selectedItem = board?.items.find((i) => i.id === selected);
  const selectedIndex = board?.items.findIndex((i) => i.id === selected) ?? -1;
  const chosenVisual = selectedItem?.kind === 'visual' ? visuals.find((p) => p.id === selectedItem.visualId) : null;
  const inspectedVisual = dialog?.type === 'visual' ? visuals.find((p) => p.id === dialog.visualId) : null;
  const renamingBoard = dialog?.type === 'rename-board' ? boards.find((b) => b.id === (dialog.boardId ?? boardId)) ?? board : null;

  // Restore saved library, IndexedDB uploads, and boards safely (backward-compatible)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = localStorage.getItem(KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed.visuals)) {
            const merged: Visual[] = [
              ...parsed.visuals,
              ...seedVisuals.filter((p) => !parsed.visuals.some((q: Visual) => q.id === p.id)),
              ...archivedVisuals.filter(
                (p) =>
                  !parsed.visuals.some((q: Visual) => q.id === p.id) &&
                  !seedVisuals.some((q) => q.id === p.id)
              ),
            ];
            // Hydrate IndexedDB assets and migrate inline upload data URLs safely
            const hydrated = await Promise.all(
              merged.map(async (v) => {
                if (v.origin === 'upload' && v.src.startsWith('idb:')) {
                  const dataUrl = await getAsset(v.id);
                  return dataUrl ? { ...v, src: dataUrl } : v;
                }
                if (v.origin === 'upload' && v.src.startsWith('data:')) {
                  await putAsset(v.id, v.src);
                }
                return v;
              })
            );
            if (active) setVisuals(hydrated);
          }
          if (Array.isArray(parsed.boards) && parsed.boards.length) {
            const safeBoards = parsed.boards.map((b: MuseBoard) => clampBoard(b));
            boardsRef.current = safeBoards;
            if (active) rawSetBoards(safeBoards);
          }
          if (typeof parsed.boardId === 'string' && active) {
            setBoardId(parsed.boardId);
          }
        }
        if (active) setSaveState('saved');
      } catch {
        if (active) {
          setSaveState('error');
          notify('Stored boards could not be restored. Sample boards are available.', { tone: 'error' });
        }
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [notify]);

  // Autosave synchronously so rapid reloads never lose the last edit
  // (personal image blobs live in IndexedDB, keeping localStorage writes tiny and fast)
  useEffect(() => {
    if (!ready) return;
    try {
      const lightweightVisuals = stripUploadData(visuals);
      localStorage.setItem(KEY, JSON.stringify({ visuals: lightweightVisuals, boards, boardId }));
      setSaveState('saved');
    } catch (err) {
      setSaveState('error');
      notify(
        isQuotaError(err)
          ? 'Browser storage is full — could not save changes. Remove large uploads or export board JSON.'
          : 'Unable to save — browser storage is unavailable. Export your board data to keep changes.',
        { tone: 'error' }
      );
    }
  }, [visuals, boards, boardId, ready, notify]);

  // Auto-fit Studio canvas once when first entering Studio on narrow/tablet viewports
  useEffect(() => {
    if (view !== 'studio' || hasAutoFittedRef.current) return;
    hasAutoFittedRef.current = true;
    const frame = requestAnimationFrame(() => {
      const width = scroller.current?.clientWidth ?? CANVAS_WIDTH;
      if (width < CANVAS_WIDTH + 32) fitCanvas();
    });
    return () => cancelAnimationFrame(frame);
  }, [view, fitCanvas]);

  // Close Board options menu on Escape or outside pointer click
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const menu = boardMenuRef.current;
      if (menu?.open && e.target instanceof Node && !menu.contains(e.target)) {
        menu.open = false;
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && boardMenuRef.current?.open) {
        boardMenuRef.current.open = false;
        boardMenuRef.current.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Extract dominant color palette from the active board's images (client-side only)
  const boardVisualSrcKey = useMemo(() => {
    if (!board) return '';
    return board.items
      .filter((i): i is Extract<BoardItem, { kind: 'visual' }> => i.kind === 'visual')
      .map((i) => visuals.find((v) => v.id === i.visualId)?.src ?? '')
      .filter(Boolean)
      .join('|');
  }, [board, visuals]);

  useEffect(() => {
    if (view !== 'studio' || !boardVisualSrcKey) {
      if (!boardVisualSrcKey) setPalette([]);
      return;
    }
    let active = true;
    const sources = boardVisualSrcKey.split('|');
    const timer = setTimeout(() => {
      void extractPaletteFromSources(sources, 6).then((swatches) => {
        if (active) setPalette(swatches);
      });
    }, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [view, boardVisualSrcKey]);

  const copySwatchHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      notify(`Copied ${hex} to clipboard.`);
      setTimeout(() => setCopiedHex((curr) => (curr === hex ? null : curr)), 1600);
    } catch {
      notify(`Hex color: ${hex} (clipboard unavailable in this browser).`, { tone: 'error' });
    }
  };

  // Global Studio keyboard shortcuts (Undo/Redo/Select-All/Escape — never hijacks typing in fields!)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (dialog) return;
      const target = e.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (typing) return;

      if (view === 'studio') {
        const mod = e.metaKey || e.ctrlKey;
        if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
          e.preventDefault();
          undo();
        } else if ((mod && e.key.toLowerCase() === 'z' && e.shiftKey) || (mod && e.key.toLowerCase() === 'y')) {
          e.preventDefault();
          redo();
        } else if (mod && e.key.toLowerCase() === 'a') {
          e.preventDefault();
          const currentBoard = boardsRef.current.find((b) => b.id === boardId) ?? boardsRef.current[0];
          if (currentBoard) setSelectedIds(currentBoard.items.map((it) => it.id));
        } else if (e.key === 'Escape' && selectedIds.length) {
          setSelectedIds([]);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, view, selectedIds, boardId, undo, redo]);

  // Dialog focus trap & Escape handler
  useEffect(() => {
    if (!dialog) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const container = dialogRef.current;
    const focusables = () =>
      Array.from(
        container?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled])') ?? []
      );
    focusables()[0]?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setDialog(null);
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      previous?.focus();
    };
  }, [dialog]);

  const displayed = useMemo(
    () =>
      visuals.filter(
        (v) =>
          !LEGACY_HIDDEN.has(v.id) &&
          (category === 'All' || v.category === category) &&
          `${v.title} ${v.tags.join(' ')} ${v.category} ${v.credit}`.toLowerCase().includes(search.toLowerCase().trim())
      ),
    [visuals, category, search]
  );

  const go = (next: View) => {
    setView(next);
    setSelected(null);
    setDragState(null);
    setGuides([]);
    setToast((prev) => (prev?.tone === 'error' ? prev : null));
    if (boardMenuRef.current) boardMenuRef.current.open = false;
  };

  const openStudio = (id: string) => {
    setBoardId(id);
    go('studio');
  };

  const trySampleRef = useRef<() => void>(() => {});
  trySampleRef.current = () => {
    const existingSample = boardsRef.current.find((b) => b.id === seedBoards[0].id);
    if (existingSample) {
      openStudio(existingSample.id);
      notify(`Opened sample board "${existingSample.name}" in Studio — your own boards were kept.`);
      return;
    }
    const freshSample = { ...seedBoards[0], createdAt: Date.now(), updatedAt: Date.now() };
    setBoards((prev) => [...prev, freshSample]);
    openStudio(freshSample.id);
    notify(`Added sample board "${freshSample.name}" in Studio — your own boards were kept.`);
  };
  useEffect(() => {
    const handler = (event: Event) => {
      const slug = (event as CustomEvent<{ slug?: string }>).detail?.slug;
      if (slug === 'muse') trySampleRef.current();
    };
    window.addEventListener('portfolio:try-sample', handler);
    return () => window.removeEventListener('portfolio:try-sample', handler);
  }, []);

  const newBoard = (visualId?: string) => {
    const name = boardName.trim();
    if (!name) {
      notify('Name your board first.', { tone: 'error' });
      return;
    }
    const id = token();
    const now = Date.now();
    const item: BoardItem[] = visualId
      ? [{ id: token(), kind: 'visual', visualId, x: 75, y: 86, width: 220 }]
      : [];
    setBoards((prev) => [
      ...prev,
      {
        id,
        name: name.slice(0, 48),
        description: boardDescription.trim().slice(0, 140),
        createdAt: now,
        updatedAt: now,
        items: item,
      },
    ]);
    setBoardId(id);
    setBoardName('');
    setBoardDescription('');
    setDialog(null);
    go('studio');
    notify(visualId ? `Created "${name}" with your saved image.` : `Created "${name}". Add images or a note to begin.`);
  };

  const saveVisual = (visualId: string, targetId: string, allowDuplicate = false) => {
    const target = boardsRef.current.find((b) => b.id === targetId);
    if (!target) return;
    const exists = target.items.some((it) => it.kind === 'visual' && it.visualId === visualId);
    if (exists && !allowDuplicate) {
      setBoardId(targetId);
      setDialog(null);
      notify(`Already on "${target.name}".`, {
        actionLabel: 'Open Studio',
        onAction: () => openStudio(targetId),
      });
      return;
    }
    setBoards((prev) =>
      prev.map((b) => {
        if (b.id !== targetId) return b;
        const pos = b.items.length;
        return touchBoard({
          ...b,
          items: [
            ...b.items,
            clampBoardItem({
              id: token(),
              kind: 'visual',
              visualId,
              x: 55 + (pos % 3) * 270,
              y: 65 + (Math.floor(pos / 3) % 2) * 312,
              width: 220,
            }),
          ],
        });
      })
    );
    setBoardId(targetId);
    setDialog(null);
    notify(`Saved to "${target.name}".`, {
      actionLabel: 'Open Studio',
      onAction: () => openStudio(targetId),
    });
  };

  const moveItem = (id: string, x: number, y: number, record = true, snap = false) => {
    const updater = (prev: MuseBoard[]) =>
      prev.map((b) => {
        if (b.id !== boardId) return b;
        const current = b.items.find((i) => i.id === id);
        if (!current) return b;
        const { w, h } = itemBox(current);
        const result = computeSnap(id, x, y, w, h, b.items, snap);
        if (snap) setGuides(result.guides);
        return {
          ...(record ? touchBoard(b) : b),
          items: b.items.map((it) => (it.id === id ? { ...it, x: result.x, y: result.y } : it)),
        };
      });
    setBoards(updater, record);
  };

  const resizeItem = (width: number) => {
    if (!selectedItem) return;
    setBoards((prev) =>
      prev.map((b) =>
        b.id !== boardId
          ? b
          : touchBoard({
              ...b,
              items: b.items.map((it) => {
                if (it.id !== selected) return it;
                const safeW = clamp(width, it.kind === 'note' ? 120 : 58, it.kind === 'note' ? 380 : 340);
                return clampBoardItem({ ...it, width: safeW });
              }),
            })
      )
    );
  };

  const rotateItem = (deg: number, targetId = selected, record = true) => {
    if (!targetId) return;
    const nextRot = normalizeRotation(deg);
    setBoards(
      (prev) =>
        prev.map((b) =>
          b.id !== boardId
            ? b
            : {
                ...(record ? touchBoard(b) : b),
                items: b.items.map((it) => (it.id === targetId ? { ...it, rotation: nextRot } : it)),
              }
        ),
      record
    );
  };

  const runAutoLayout = (kind: AutoLayoutKind) => {
    if (!board || !board.items.length) return;
    setBoards((prev) =>
      prev.map((b) =>
        b.id !== boardId ? b : touchBoard({ ...b, items: applyAutoLayout(kind, b.items) })
      )
    );
    const label = kind === 'grid' ? 'Grid' : kind === 'editorial' ? 'Editorial' : 'Collage';
    notify(`Applied ${label} layout. Press Ctrl/⌘+Z to undo.`);
  };

  const reorderItem = (direction: 'forward' | 'backward' | 'front' | 'back') => {
    if (!selectedIds.length || !board) return;
    const idSet = new Set(selectedIds);
    setBoards((prev) =>
      prev.map((b) => {
        if (b.id !== boardId) return b;
        const copy = [...b.items];
        if (direction === 'front') {
          const rest = copy.filter((i) => !idSet.has(i.id));
          const picked = copy.filter((i) => idSet.has(i.id));
          return touchBoard({ ...b, items: [...rest, ...picked] });
        }
        if (direction === 'back') {
          const picked = copy.filter((i) => idSet.has(i.id));
          const rest = copy.filter((i) => !idSet.has(i.id));
          return touchBoard({ ...b, items: [...picked, ...rest] });
        }
        if (direction === 'forward') {
          for (let i = copy.length - 2; i >= 0; i -= 1) {
            if (idSet.has(copy[i].id) && !idSet.has(copy[i + 1].id)) {
              [copy[i], copy[i + 1]] = [copy[i + 1], copy[i]];
            }
          }
          return touchBoard({ ...b, items: copy });
        }
        for (let i = 1; i < copy.length; i += 1) {
          if (idSet.has(copy[i].id) && !idSet.has(copy[i - 1].id)) {
            [copy[i], copy[i - 1]] = [copy[i - 1], copy[i]];
          }
        }
        return touchBoard({ ...b, items: copy });
      })
    );
    const msg =
      direction === 'front'
        ? 'Brought to front.'
        : direction === 'back'
          ? 'Sent to back.'
          : direction === 'forward'
            ? 'Moved forward.'
            : 'Moved backward.';
    notify(msg);
  };

  const removeSelected = () => {
    if (!selectedIds.length) return;
    const idSet = new Set(selectedIds);
    setBoards((prev) =>
      prev.map((b) => (b.id !== boardId ? b : touchBoard({ ...b, items: b.items.filter((i) => !idSet.has(i.id)) })))
    );
    notify(idSet.size > 1 ? `Removed ${idSet.size} items from this board.` : 'Removed from this board.');
    setSelectedIds([]);
  };

  const moveToBoard = (target: string) => {
    if (!selectedItem || !target || target === boardId) return;
    const targetBoard = boards.find((b) => b.id === target);
    setBoards((prev) =>
      prev.map((b) =>
        b.id === boardId
          ? touchBoard({ ...b, items: b.items.filter((i) => i.id !== selectedItem.id) })
          : b.id === target
            ? touchBoard({ ...b, items: [...b.items, clampBoardItem({ ...selectedItem, x: 40, y: 40 })] })
            : b
      )
    );
    setSelected(null);
    notify(`Moved to "${targetBoard?.name ?? 'board'}".`, {
      actionLabel: 'Open',
      onAction: () => openStudio(target),
    });
  };

  const updateNote = (text: string) => {
    if (!selected) return;
    const now = Date.now();
    const shouldRecord =
      !noteTypingRef.current || noteTypingRef.current.itemId !== selected || now - noteTypingRef.current.at > 900;
    noteTypingRef.current = { itemId: selected, at: now };
    setBoards(
      (prev) =>
        prev.map((b) =>
          b.id !== boardId
            ? b
            : touchBoard({
                ...b,
                items: b.items.map((it) => (it.id === selected && it.kind === 'note' ? { ...it, text: text.slice(0, 240) } : it)),
              })
        ),
      shouldRecord
    );
  };

  const updateNoteColor = (color: 'yellow' | 'pink' | 'blue') => {
    if (!selected) return;
    setBoards((prev) =>
      prev.map((b) =>
        b.id !== boardId
          ? b
          : touchBoard({
              ...b,
              items: b.items.map((it) => (it.id === selected && it.kind === 'note' ? { ...it, color } : it)),
            })
      )
    );
  };

  const renameBoard = () => {
    const targetId = dialog?.type === 'rename-board' ? (dialog.boardId ?? boardId) : boardId;
    const trimmed = boardName.trim();
    if (!trimmed) return;
    setBoards((prev) =>
      prev.map((b) =>
        b.id === targetId ? touchBoard({ ...b, name: trimmed.slice(0, 48), description: boardDescription.trim().slice(0, 140) }) : b
      )
    );
    setBoardName('');
    setBoardDescription('');
    setDialog(null);
    notify('Board details updated.');
  };

  const duplicateBoard = (targetId = boardId) => {
    const source = boards.find((b) => b.id === targetId);
    if (!source) return;
    const now = Date.now();
    const copyId = token();
    const copy: MuseBoard = {
      ...source,
      id: copyId,
      name: `${source.name} copy`.slice(0, 48),
      createdAt: now,
      updatedAt: now,
      items: source.items.map((it) => ({ ...it, id: token() })),
    };
    setBoards((prev) => [...prev, copy]);
    setBoardId(copyId);
    if (boardMenuRef.current) boardMenuRef.current.open = false;
    notify(`Duplicated "${source.name}".`, {
      actionLabel: 'Open Studio',
      onAction: () => openStudio(copyId),
    });
  };

  const deleteBoard = (targetId = boardId) => {
    const target = boards.find((b) => b.id === targetId);
    if (!target) return;
    if (!window.confirm(`Delete the board "${target.name}"? This removes its layout and notes. Saved images stay in Discover.`)) {
      return;
    }
    const remaining = boards.filter((b) => b.id !== targetId);
    const next = remaining[0] ?? {
      id: token(),
      name: 'Untitled board',
      description: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      items: [],
    };
    setBoards(remaining.length ? remaining : [next]);
    if (boardId === targetId) {
      setBoardId(next.id);
      setSelected(null);
    }
    if (boardMenuRef.current) boardMenuRef.current.open = false;
    notify(`Deleted "${target.name}".`);
  };

  const removeUpload = async (visual: Visual) => {
    if (visual.origin !== 'upload') return;
    const usedCount = boards.filter((b) => b.items.some((i) => i.kind === 'visual' && i.visualId === visual.id)).length;
    const msg = usedCount
      ? `Remove "${visual.title}" from your library? It will also be removed from ${plural(usedCount, 'board')}.`
      : `Remove "${visual.title}" from your private library?`;
    if (!window.confirm(msg)) return;
    await deleteAsset(visual.id);
    setVisuals((prev) => prev.filter((v) => v.id !== visual.id));
    setBoards((prev) =>
      prev.map((b) =>
        b.items.some((i) => i.kind === 'visual' && i.visualId === visual.id)
          ? touchBoard({ ...b, items: b.items.filter((i) => !(i.kind === 'visual' && i.visualId === visual.id)) })
          : b
      )
    );
    setDialog(null);
    notify(`Removed "${visual.title}".`);
  };

  const removeItem = () => removeSelected();

  const addNote = () => {
    if (!noteText.trim()) return;
    const id = token();
    setBoards((prev) =>
      prev.map((b) => {
        if (b.id !== boardId) return b;
        const offset = (b.items.length % 4) * 24;
        return touchBoard({
          ...b,
          items: [
            ...b.items,
            clampBoardItem({
              id,
              kind: 'note',
              text: noteText.trim().slice(0, 240),
              color: noteColor,
              x: 310 + offset,
              y: 250 + offset,
              width: 220,
              height: 180,
            }),
          ],
        });
      })
    );
    setSelected(id);
    setNoteText('');
    setDialog(null);
    notify('Note added to Studio.');
  };

  const exportBoardData = () => {
    const usedVisuals = visuals.filter((v) => board.items.some((i) => i.kind === 'visual' && i.visualId === v.id));
    toFile(
      JSON.stringify(
        {
          version: 2,
          product: 'Muse',
          exportedAt: new Date().toISOString(),
          board,
          visuals: usedVisuals,
        },
        null,
        2
      ),
      `${board.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'board'}-muse.json`,
      'application/json'
    );
    if (boardMenuRef.current) boardMenuRef.current.open = false;
    notify(`Exported editable JSON for "${board.name}".`);
  };

  const importBoardJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseMuseBoardImport(text, new Set(visuals.map((v) => v.id)));
      if (!result.ok) {
        notify(result.error, { tone: 'error' });
        return;
      }
      if (result.visuals.length) {
        for (const v of result.visuals) {
          if (v.origin === 'upload' && v.src.startsWith('data:')) {
            await putAsset(v.id, v.src);
          }
        }
        setVisuals((prev) => [...result.visuals, ...prev]);
      }
      setBoards((prev) => [...prev, result.board]);
      setBoardId(result.board.id);
      go('studio');
      notify(
        result.warning
          ? `Imported "${result.board.name}". ${result.warning}`
          : `Imported "${result.board.name}".`,
        { tone: result.warning ? 'error' : 'info' }
      );
    } catch {
      notify('Could not read that JSON file. Try another Muse export.', { tone: 'error' });
    } finally {
      if (jsonImportRef.current) jsonImportRef.current.value = '';
    }
  };

  const exportBoardImage = async () => {
    if (exporting) return;
    if (!board.items.length) {
      notify('Add at least one image or note before exporting PNG.', { tone: 'error' });
      return;
    }
    setExporting(true);
    try {
      const png = await makeBoardPng(board, visuals);
      const url = URL.createObjectURL(png);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${board.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'board'}-muse.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      notify(`Exported "${board.name}" as a 2020×1510 PNG.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not export this PNG. Try exporting editable JSON instead.', {
        tone: 'error',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleUploadFiles = useCallback(
    async (fileList: FileList | File[] | null, options?: { placeOnBoard?: boolean; dropX?: number; dropY?: number }) => {
      if (!fileList?.length) return;
      const all = Array.from(fileList);
      const unsupported = all.filter((f) => !ALLOWED_MIME.has(f.type));
      const typed = all.filter((f) => ALLOWED_MIME.has(f.type));
      const oversized = typed.filter((f) => f.size > MAX_UPLOAD_BYTES);
      const valid = typed.filter((f) => f.size <= MAX_UPLOAD_BYTES).slice(0, MAX_BATCH_UPLOAD);

      if (!valid.length) {
        const msgParts: string[] = [];
        if (unsupported.length) {
          const names = unsupported.slice(0, 3).map((f) => `"${f.name}"`).join(', ');
          msgParts.push(`Unsupported file type (${names}). Use JPEG, PNG, WebP, or GIF images.`);
        }
        if (oversized.length) {
          msgParts.push(`${plural(oversized.length, 'image')} exceeded the 12 MB limit.`);
        }
        notify(msgParts.join(' ') || 'Unsupported file type. Import JPEG, PNG, WebP, or GIF images.', { tone: 'error' });
        if (uploadRef.current) uploadRef.current.value = '';
        return;
      }

      try {
        setImporting(true);
        setImportProgress(`Adding 0 of ${valid.length}…`);
        const imported: Visual[] = [];
        let quotaHit = false;
        let idbUsed = true;
        let failedCount = 0;

        for (let idx = 0; idx < valid.length; idx += 1) {
          const file = valid[idx];
          setImportProgress(`Adding ${idx + 1} of ${valid.length}…`);
          try {
            const { dataUrl, width, height } = await optimizedDataURL(file);
            const id = token();
            const stored = await putAssetDetailed(id, dataUrl);
            if (!stored.ok) {
              if (stored.quotaExceeded) {
                quotaHit = true;
                break;
              }
              idbUsed = false;
            }
            imported.push({
              id,
              title: file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ').slice(0, 55) || 'Pasted image',
              src: dataUrl,
              width,
              height,
              category: 'Photography',
              tags: ['my upload'],
              origin: 'upload',
              credit: idbUsed
                ? 'Personal import · optimized locally (max 1000px JPEG)'
                : 'Personal import · stored in browser session',
            });
          } catch {
            failedCount += 1;
          }
        }

        if (quotaHit) {
          setSaveState('error');
          notify(
            `Browser storage is full — stopped after ${plural(imported.length, 'image')}. Delete unused uploads or export board JSON.`,
            { tone: 'error' }
          );
        }

        if (imported.length) {
          setVisuals((prev) => [...imported, ...prev]);
          if (options?.placeOnBoard) {
            const baseX = options.dropX ?? 80;
            const baseY = options.dropY ?? 80;
            const targetBoardId = boardId;
            const newItems: BoardItem[] = imported.map((v, i) =>
              clampBoardItem({
                id: token(),
                kind: 'visual',
                visualId: v.id,
                x: baseX + (i % 6) * 28,
                y: baseY + Math.floor(i / 6) * 28,
                width: imported.length > 15 ? 110 : 200,
              })
            );
            setBoards((prev) =>
              prev.map((b) =>
                b.id !== targetBoardId ? b : touchBoard({ ...b, items: [...b.items, ...newItems] })
              )
            );
            setSelectedIds(newItems.map((it) => it.id));
          } else {
            setCategory('All');
            setSearch('');
            go('discover');
          }

          if (!quotaHit) {
            const notes: string[] = [];
            if (unsupported.length) notes.push(`${unsupported.length} unsupported skipped`);
            if (oversized.length) notes.push(`${oversized.length} over 12 MB skipped`);
            if (failedCount) notes.push(`${failedCount} unreadable skipped`);
            const extra = typed.length > MAX_BATCH_UPLOAD ? `; capped at ${MAX_BATCH_UPLOAD} per batch` : '';
            const suffix = notes.length || extra ? ` (${notes.join(', ')}${extra})` : '';
            notify(
              options?.placeOnBoard
                ? `Added ${plural(imported.length, 'image')} to this board.${suffix}`
                : `Added ${plural(imported.length, 'image')} to your private library.${suffix}`
            );
          }
        } else if (!quotaHit) {
          notify('Those images could not be read. Try another JPEG, PNG, WebP, or GIF file.', { tone: 'error' });
        }
      } finally {
        setImporting(false);
        setImportProgress('');
        if (uploadRef.current) uploadRef.current.value = '';
      }
    },
    [boardId, notify, setBoards]
  );

  // Support Ctrl/⌘+V paste of one or multiple images anywhere in Discover or Studio
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (dialog || view === 'boards') return;
      const target = e.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (typing) return;
      const items = Array.from(e.clipboardData?.items ?? []);
      const files = items
        .filter((it) => it.kind === 'file' && ALLOWED_MIME.has(it.type))
        .map((it) => it.getAsFile())
        .filter((f): f is File => !!f);
      if (!files.length) return;
      e.preventDefault();
      void handleUploadFiles(files, { placeOnBoard: view === 'studio' });
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [dialog, view, handleUploadFiles]);

  const handleItemPointerDown = (e: React.PointerEvent<HTMLDivElement>, it: BoardItem) => {
    if (e.button !== 0 || panning) return;
    if ((e.target as HTMLElement).closest('.muse-resize-handle, .muse-rotate-handle')) return;
    const { w, h } = itemBox(it);

    let nextSelected: string[];
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      nextSelected = selectedIds.includes(it.id)
        ? selectedIds.filter((id) => id !== it.id)
        : [...selectedIds, it.id];
      if (!nextSelected.length) {
        setSelectedIds([]);
        return;
      }
      setSelectedIds(nextSelected);
    } else if (selectedIds.includes(it.id) && selectedIds.length > 1) {
      nextSelected = selectedIds;
    } else {
      nextSelected = [it.id];
      setSelectedIds(nextSelected);
    }

    const currentItems = boardsRef.current.find((b) => b.id === boardId)?.items ?? [];
    const origins: Record<string, { x: number; y: number }> = {};
    for (const item of currentItems) {
      if (nextSelected.includes(item.id)) {
        origins[item.id] = { x: item.x, y: item.y };
      }
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      mode: 'move',
      id: it.id,
      targetIds: nextSelected,
      startX: e.clientX,
      startY: e.clientY,
      originX: it.x,
      originY: it.y,
      originW: w,
      originH: h,
      originRot: it.rotation ?? 0,
      centerClientX: 0,
      centerClientY: 0,
      startAngle: 0,
      origins,
      snapshot: boardsRef.current,
      moved: false,
    });
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLButtonElement>, it: BoardItem) => {
    e.stopPropagation();
    if (e.button !== 0 || panning) return;
    const { w, h } = itemBox(it);
    setSelectedIds([it.id]);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      mode: 'resize',
      id: it.id,
      targetIds: [it.id],
      startX: e.clientX,
      startY: e.clientY,
      originX: it.x,
      originY: it.y,
      originW: w,
      originH: h,
      originRot: it.rotation ?? 0,
      centerClientX: 0,
      centerClientY: 0,
      startAngle: 0,
      origins: { [it.id]: { x: it.x, y: it.y } },
      snapshot: boardsRef.current,
      moved: false,
    });
  };

  const handleRotatePointerDown = (e: React.PointerEvent<HTMLButtonElement>, it: BoardItem) => {
    e.stopPropagation();
    if (e.button !== 0 || panning) return;
    const card = e.currentTarget.parentElement;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    const { w, h } = itemBox(it);
    setSelectedIds([it.id]);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      mode: 'rotate',
      id: it.id,
      targetIds: [it.id],
      startX: e.clientX,
      startY: e.clientY,
      originX: it.x,
      originY: it.y,
      originW: w,
      originH: h,
      originRot: it.rotation ?? 0,
      centerClientX: cx,
      centerClientY: cy,
      startAngle,
      origins: { [it.id]: { x: it.x, y: it.y } },
      snapshot: boardsRef.current,
      moved: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragState) return;
    if (dragState.mode === 'rotate') {
      const currentAngle = Math.atan2(e.clientY - dragState.centerClientY, e.clientX - dragState.centerClientX) * (180 / Math.PI);
      const rawRot = dragState.originRot + (currentAngle - dragState.startAngle);
      const snappedRot = e.shiftKey ? Math.round(rawRot / 15) * 15 : Math.abs(rawRot) < 2.5 ? 0 : rawRot;
      if (!dragState.moved) setDragState((d) => (d ? { ...d, moved: true } : null));
      rotateItem(snappedRot, dragState.id, false);
      return;
    }

    const dx = (e.clientX - dragState.startX) / zoom;
    const dy = (e.clientY - dragState.startY) / zoom;
    if (!dragState.moved && Math.abs(dx) < 2 && Math.abs(dy) < 2) return;

    if (!dragState.moved) {
      setDragState((d) => (d ? { ...d, moved: true } : null));
    }

    if (dragState.mode === 'move') {
      if (dragState.targetIds.length <= 1) {
        moveItem(dragState.id, dragState.originX + dx, dragState.originY + dy, false, snapEnabled);
      } else {
        // Group drag preserves relative offsets across all selected items
        const idSet = new Set(dragState.targetIds);
        setBoards((prev) =>
          prev.map((b) => {
            if (b.id !== boardId) return b;
            const anchor = b.items.find((it) => it.id === dragState.id);
            const anchorBox = anchor ? itemBox(anchor) : { w: dragState.originW, h: dragState.originH };
            const others = b.items.filter((it) => !idSet.has(it.id));
            const snapRes = computeSnap(
              dragState.id,
              dragState.originX + dx,
              dragState.originY + dy,
              anchorBox.w,
              anchorBox.h,
              others,
              snapEnabled
            );
            setGuides(snapEnabled ? snapRes.guides : []);
            const appliedDx = snapRes.x - dragState.originX;
            const appliedDy = snapRes.y - dragState.originY;
            return {
              ...b,
              items: b.items.map((it) => {
                if (!idSet.has(it.id)) return it;
                const orig = dragState.origins[it.id] ?? { x: it.x, y: it.y };
                const box = itemBox(it);
                return {
                  ...it,
                  x: clamp(orig.x + appliedDx, CANVAS_PAD, Math.max(CANVAS_PAD, CANVAS_WIDTH - CANVAS_PAD - box.w)),
                  y: clamp(orig.y + appliedDy, CANVAS_PAD, Math.max(CANVAS_PAD, CANVAS_HEIGHT - CANVAS_PAD - box.h)),
                };
              }),
            };
          }),
          false
        );
      }
    } else {
      setBoards(
        (prev) =>
          prev.map((b) => {
            if (b.id !== boardId) return b;
            return {
              ...b,
              items: b.items.map((it) => {
                if (it.id !== dragState.id) return it;
                if (it.kind === 'note') {
                  const nextW = clamp(Math.round(dragState.originW + dx), 120, Math.min(380, CANVAS_WIDTH - CANVAS_PAD - it.x));
                  const nextH = clamp(Math.round(dragState.originH + dy), 90, Math.min(360, CANVAS_HEIGHT - CANVAS_PAD - it.y));
                  return { ...it, width: nextW, height: nextH };
                }
                const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy / 1.2;
                const maxByBounds = Math.min(
                  340,
                  CANVAS_WIDTH - CANVAS_PAD - it.x,
                  (CANVAS_HEIGHT - CANVAS_PAD - it.y) / 1.2
                );
                const nextW = clamp(Math.round(dragState.originW + delta), 58, Math.max(58, maxByBounds));
                return { ...it, width: nextW };
              }),
            };
          }),
        false
      );
    }
  };

  const finishPointer = () => {
    if (dragState?.moved) {
      setHistory((h) => ({ past: [...h.past.slice(-(HISTORY_LIMIT - 1)), dragState.snapshot], future: [] }));
      setBoards((prev) => prev.map((b) => (b.id === boardId ? touchBoard(b) : b)), false);
    }
    setDragState(null);
    setGuides([]);
  };

  const keyNudge = (e: React.KeyboardEvent<HTMLDivElement>, it: BoardItem) => {
    const step = e.shiftKey ? 32 : 12;
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
    if (dx || dy) {
      e.preventDefault();
      const targets = selectedIds.includes(it.id) && selectedIds.length > 1 ? selectedIds : [it.id];
      setSelectedIds(targets);
      const idSet = new Set(targets);
      setBoards((prev) =>
        prev.map((b) =>
          b.id !== boardId
            ? b
            : touchBoard({
                ...b,
                items: b.items.map((item) => {
                  if (!idSet.has(item.id)) return item;
                  const box = itemBox(item);
                  return {
                    ...item,
                    x: clamp(item.x + dx, CANVAS_PAD, Math.max(CANVAS_PAD, CANVAS_WIDTH - CANVAS_PAD - box.w)),
                    y: clamp(item.y + dy, CANVAS_PAD, Math.max(CANVAS_PAD, CANVAS_HEIGHT - CANVAS_PAD - box.h)),
                  };
                }),
              })
        )
      );
    }
    if (e.key === '[' || e.key === ']') {
      e.preventDefault();
      const rotStep = e.shiftKey ? 15 : 5;
      const delta = e.key === '[' ? -rotStep : rotStep;
      rotateItem((it.rotation ?? 0) + delta, it.id, true);
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (e.shiftKey || e.metaKey || e.ctrlKey) {
        setSelectedIds((prev) => (prev.includes(it.id) ? prev.filter((x) => x !== it.id) : [...prev, it.id]));
      } else {
        setSelectedIds([it.id]);
      }
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      const targets = selectedIds.includes(it.id) ? selectedIds : [it.id];
      const idSet = new Set(targets);
      setBoards((prev) =>
        prev.map((b) => (b.id !== boardId ? b : touchBoard({ ...b, items: b.items.filter((item) => !idSet.has(item.id)) })))
      );
      setSelectedIds([]);
      notify(idSet.size > 1 ? `Removed ${idSet.size} items from this board.` : 'Removed from this board.');
    }
  };

  const saveLabel =
    saveState === 'saving'
      ? 'Saving…'
      : saveState === 'error'
        ? 'Unable to save'
        : 'Saved locally';

  return (
    <div
      className="muse-app"
      aria-label="Muse moodboard application"
      onDragOver={(e) => {
        if (view === 'boards') return;
        if (Array.from(e.dataTransfer.types).includes('Files')) {
          e.preventDefault();
          setDropActive(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropActive(false);
      }}
      onDrop={(e) => {
        setDropActive(false);
        if (view === 'boards') return;
        if (e.dataTransfer.files?.length) {
          e.preventDefault();
          if (view === 'studio' && workspaceRef.current) {
            const rect = workspaceRef.current.getBoundingClientRect();
            const dropX = clamp(Math.round((e.clientX - rect.left) / zoom - 100), CANVAS_PAD, CANVAS_WIDTH - 220);
            const dropY = clamp(Math.round((e.clientY - rect.top) / zoom - 100), CANVAS_PAD, CANVAS_HEIGHT - 240);
            void handleUploadFiles(e.dataTransfer.files, { placeOnBoard: true, dropX, dropY });
          } else {
            void handleUploadFiles(e.dataTransfer.files);
          }
        }
      }}
    >
      <header className="muse-top">
        <strong className="muse-wordmark">
          muse<span>.</span>
        </strong>
        <nav aria-label="Muse views">
          <button aria-current={view === 'discover' ? 'page' : undefined} onClick={() => go('discover')}>
            Discover
          </button>
          <button aria-current={view === 'boards' ? 'page' : undefined} onClick={() => go('boards')}>
            Boards
          </button>
          <button aria-current={view === 'studio' ? 'page' : undefined} onClick={() => go('studio')}>
            Studio
          </button>
        </nav>
        <div className="muse-top-actions">
          <span className={`muse-save-status muse-save-${saveState}`} aria-live="polite">
            <i aria-hidden="true" />
            {saveLabel}
          </span>
          <button disabled={importing} onClick={() => uploadRef.current?.click()}>
            {importing ? importProgress || 'Adding images…' : 'Add images'}
          </button>
        </div>
      </header>

      <input
        ref={uploadRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        aria-label="Import your own images"
        onChange={(e) => void handleUploadFiles(e.target.files)}
      />
      <input
        ref={jsonImportRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="Import board JSON file"
        onChange={(e) => void importBoardJson(e.target.files?.[0])}
      />

      {dropActive && view !== 'boards' && (
        <div className="muse-drop-overlay" aria-hidden="true">
          <div>
            <strong>
              {view === 'studio'
                ? `Drop images onto "${board?.name ?? 'this board'}"`
                : 'Drop images to add to your private library'}
            </strong>
            <p>JPEG, PNG, WebP, or GIF · Max 12 MB each · Stored only in this browser</p>
          </div>
        </div>
      )}

      {toast && (
        <div className={`muse-toast ${toast.tone === 'error' ? 'muse-toast-error' : ''}`} role="status">
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              className="muse-toast-action"
              onClick={() => {
                const action = toast.onAction;
                setToast(null);
                action?.();
              }}
            >
              {toast.actionLabel} ↗
            </button>
          )}
          <button aria-label="Dismiss notification" onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}

      <div className="muse-main">
        {view === 'discover' && (
          <section>
            <div className="muse-discovery-title">
              <div>
                <h2>A place for your next idea.</h2>
                <p>Collect curated references or drop your own images, then arrange them into a board in Studio.</p>
              </div>
              <span className="muse-result-count" aria-live="polite">
                {plural(displayed.length, 'reference')}
              </span>
            </div>

            <div className="muse-controls">
              <label className="muse-search">
                <span className="sr-only">Search curated gallery and uploaded images</span>
                <input
                  type="search"
                  placeholder="Search images, tags, or moods…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button onClick={() => setSearch('')} aria-label="Clear search">
                    ×
                  </button>
                )}
              </label>
              <div className="muse-filter-row">
                <div className="muse-filter" role="group" aria-label="Filter visuals">
                  {categories.map((c) => (
                    <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>
                      {c}
                    </button>
                  ))}
                </div>
                <span className="muse-search-scope">Curated library + local uploads</span>
              </div>
            </div>

            {displayed.length ? (
              <div className="muse-gallery">
                {displayed.map((p, i) => {
                  const savedCount = boards.filter((b) =>
                    b.items.some((it) => it.kind === 'visual' && it.visualId === p.id)
                  ).length;
                  const broken = brokenIds.has(p.id) || p.src.startsWith('idb:');
                  return (
                    <article className="muse-tile" key={p.id}>
                      <button
                        className="muse-visual-open"
                        onClick={() => setDialog({ type: 'visual', visualId: p.id })}
                        aria-label={`Preview ${p.title}`}
                      >
                        {broken ? (
                          <div className="muse-broken-frame">
                            <span>Image unavailable</span>
                            <small>Stored locally — re-import if cleared</small>
                          </div>
                        ) : (
                          <Image
                            src={p.src}
                            width={p.width ?? 1000}
                            height={p.height ?? 750}
                            alt={p.title}
                            sizes="(max-width: 620px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            priority={i < 2}
                            onError={() => markBroken(p.id)}
                          />
                        )}
                      </button>
                      <div className="muse-tile-meta">
                        <div className="muse-tile-caption">
                          <strong>{p.title}</strong>
                          {savedCount > 0 && <small>In {plural(savedCount, 'board')}</small>}
                        </div>
                        <button
                          className="muse-save"
                          aria-label={`Save ${p.title} to a board`}
                          onClick={() => setDialog({ type: 'save', visualId: p.id })}
                        >
                          Save +
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="product-empty muse-empty">
                <h3>No matching references</h3>
                <p>Search covers only this curated sample gallery and your local uploads.</p>
                <button
                  onClick={() => {
                    setSearch('');
                    setCategory('All');
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}

            <p className="muse-credit">
              Sample references are not Daven’s photography; source credits appear inside each preview. Personal imports
              are optimized (max 1000px JPEG) and stay only in this browser. Clearing site storage removes saved boards
              and uploads; boards do not sync across devices.
            </p>
          </section>
        )}

        {view === 'boards' && (
          <section>
            <div className="muse-view-heading">
              <div>
                <h2>Your boards</h2>
                <p className="muse-view-sub">Stored locally in this browser. Open any board to arrange, annotate, or export.</p>
              </div>
              <div className="muse-heading-actions">
                <button onClick={() => jsonImportRef.current?.click()}>Import board (JSON)</button>
                <button
                  className="muse-primary"
                  onClick={() => {
                    setBoardName('');
                    setBoardDescription('');
                    setDialog({ type: 'new-board' });
                  }}
                >
                  New board +
                </button>
              </div>
            </div>

            <div className="muse-board-grid">
              {boards.map((b) => {
                const covers = b.items
                  .filter((i) => i.kind === 'visual')
                  .map((i) => visuals.find((v) => i.kind === 'visual' && v.id === i.visualId))
                  .filter((v): v is Visual => !!v)
                  .slice(0, 3);
                const imgCount = b.items.filter((i) => i.kind === 'visual').length;
                const noteCount = b.items.filter((i) => i.kind === 'note').length;
                const edited = formatEdited(b.updatedAt ?? b.createdAt);
                return (
                  <article className="muse-board-tile" key={b.id}>
                    <button className="muse-board-card" onClick={() => openStudio(b.id)}>
                      <div className="muse-board-covers">
                        {covers.length ? (
                          covers.map((v) =>
                            brokenIds.has(v.id) || v.src.startsWith('idb:') ? (
                              <span className="muse-cover-missing" key={v.id}>
                                Missing
                              </span>
                            ) : (
                              <img src={v.src} alt="" key={v.id} onError={() => markBroken(v.id)} />
                            )
                          )
                        ) : (
                          <span className="muse-cover-empty">＋</span>
                        )}
                      </div>
                      <strong>{b.name}</strong>
                      {b.description && <p className="muse-board-desc">{b.description}</p>}
                      <small>
                        {plural(imgCount, 'saved image')} · {plural(noteCount, 'note')}
                        {edited ? ` · ${edited}` : ''}
                      </small>
                    </button>
                    <div className="muse-board-card-actions">
                      <button onClick={() => openStudio(b.id)}>Open</button>
                      <button
                        onClick={() => {
                          setBoardName(b.name);
                          setBoardDescription(b.description ?? '');
                          setDialog({ type: 'rename-board', boardId: b.id });
                        }}
                      >
                        Rename
                      </button>
                      <button onClick={() => duplicateBoard(b.id)}>Duplicate</button>
                      <button className="muse-danger-text" onClick={() => deleteBoard(b.id)}>
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}

              <button
                className="muse-board-new"
                onClick={() => {
                  setBoardName('');
                  setBoardDescription('');
                  setDialog({ type: 'new-board' });
                }}
              >
                ＋ Create a board
              </button>
            </div>
          </section>
        )}

        {view === 'studio' && board && (
          <section className="muse-studio">
            <div className="muse-studio-head">
              <label>
                <span className="sr-only">Choose board</span>
                <select
                  aria-label="Choose board"
                  value={boardId}
                  onChange={(e) => {
                    setBoardId(e.target.value);
                    setSelected(null);
                    setDragState(null);
                    setGuides([]);
                  }}
                >
                  {boards.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
              <button onClick={() => setDialog({ type: 'new-note' })}>Add note</button>
              <button onClick={() => go('discover')}>Add image</button>
              <button disabled={!history.past.length} onClick={undo} title="Undo (Ctrl/⌘ + Z)">
                Undo
              </button>
              <button disabled={!history.future.length} onClick={redo} title="Redo (Ctrl/⌘ + Shift + Z)">
                Redo
              </button>
              <button className="muse-primary" onClick={() => void exportBoardImage()} disabled={exporting}>
                {exporting ? 'Exporting…' : 'Export image (PNG)'}
              </button>
              <details className="muse-tips">
                <summary>Canvas tips</summary>
                <div className="muse-tips-panel">
                  <p><strong>Select</strong> any image or note to resize, reorder layers, move across boards, or remove it.</p>
                  <p><strong>Arrange</strong> by dragging on the canvas, dragging corner handles to resize, or nudging with arrow keys.</p>
                  <p><strong>History</strong> — Ctrl/⌘+Z undoes edits; Delete removes the selected element.</p>
                </div>
              </details>
              <details className="product-menu" ref={boardMenuRef}>
                <summary>Board options</summary>
                <div>
                  <button
                    onClick={() => {
                      setBoardName(board.name);
                      setBoardDescription(board.description ?? '');
                      if (boardMenuRef.current) boardMenuRef.current.open = false;
                      setDialog({ type: 'rename-board', boardId: board.id });
                    }}
                  >
                    Rename board
                  </button>
                  <button onClick={() => duplicateBoard(board.id)}>Duplicate board</button>
                  <button onClick={exportBoardData}>Export editable data (JSON)</button>
                  <button
                    onClick={() => {
                      if (boardMenuRef.current) boardMenuRef.current.open = false;
                      jsonImportRef.current?.click();
                    }}
                  >
                    Import board (JSON)
                  </button>
                  <button className="muse-danger-text" onClick={() => deleteBoard(board.id)}>
                    Delete board
                  </button>
                </div>
              </details>
            </div>

            <div className="muse-canvas-tools">
              <button onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.1).toFixed(2))))} disabled={zoom <= 0.25} aria-label="Zoom out">
                −
              </button>
              <span className="muse-zoom-val">{Math.round(zoom * 100)}%</span>
              <button onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))} disabled={zoom >= 2} aria-label="Zoom in">
                +
              </button>
              <button onClick={fitCanvas}>Fit canvas</button>
              <button aria-pressed={panning} onClick={() => setPanning(!panning)}>
                Pan
              </button>
              <button aria-pressed={snapEnabled} onClick={() => setSnapEnabled(!snapEnabled)}>
                Snap
              </button>
              <div className="muse-layout-group" role="group" aria-label="Auto-layout board">
                <span>Layout</span>
                <button type="button" disabled={!board.items.length} onClick={() => runAutoLayout('grid')}>
                  Grid
                </button>
                <button type="button" disabled={!board.items.length} onClick={() => runAutoLayout('editorial')}>
                  Editorial
                </button>
                <button type="button" disabled={!board.items.length} onClick={() => runAutoLayout('collage')}>
                  Collage
                </button>
              </div>
              <span className="muse-canvas-hint">
                Shift+click multi-select · [ ] rotate · Ctrl/⌘+V paste images · Ctrl/⌘+Z undo
              </span>
            </div>

            {palette.length > 0 && (
              <div className="muse-palette-bar" aria-label="Board color palette">
                <span className="muse-palette-label">Palette</span>
                <div className="muse-palette-swatches">
                  {palette.map((swatch) => (
                    <button
                      type="button"
                      key={swatch.hex}
                      className="muse-swatch"
                      onClick={() => void copySwatchHex(swatch.hex)}
                      aria-label={`Copy hex color ${swatch.hex}`}
                      title={`Click to copy ${swatch.hex}`}
                    >
                      <i style={{ background: swatch.hex }} aria-hidden="true" />
                      <span>{copiedHex === swatch.hex ? 'Copied!' : swatch.hex}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div
              className={`muse-workspace-scroll ${panning ? 'is-panning' : ''}`}
              ref={scroller}
              tabIndex={0}
              aria-label="Scrollable canvas. Use arrow keys to pan."
              onPointerDown={(e) => {
                if (!panning) return;
                panStart.current = {
                  x: e.clientX,
                  y: e.clientY,
                  left: e.currentTarget.scrollLeft,
                  top: e.currentTarget.scrollTop,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const p = panStart.current;
                if (!p) return;
                e.currentTarget.scrollLeft = p.left - (e.clientX - p.x);
                e.currentTarget.scrollTop = p.top - (e.clientY - p.y);
              }}
              onPointerUp={() => {
                panStart.current = null;
              }}
              onPointerCancel={() => {
                panStart.current = null;
              }}
            >
              <div className="muse-canvas-stage" style={{ width: CANVAS_WIDTH * zoom, height: CANVAS_HEIGHT * zoom }}>
                <div
                  ref={workspaceRef}
                  className="muse-canvas"
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
                  aria-label="Spatial board editor"
                  onClick={() => setSelected(null)}
                >
                  {guides.map((g, idx) => (
                    <div
                      key={`${g.axis}-${g.pos}-${idx}`}
                      className={`muse-guide muse-guide-${g.axis}`}
                      style={g.axis === 'x' ? { left: g.pos } : { top: g.pos }}
                      aria-hidden="true"
                    />
                  ))}

                  {board.items.map((it, idx) => {
                    const v = it.kind === 'visual' ? visuals.find((p) => p.id === it.visualId) : null;
                    const { w, h } = itemBox(it);
                    const isSelected = selectedIds.includes(it.id);
                    const showHandles = isSelected && selectedIds.length === 1;
                    const rot = it.rotation ?? 0;
                    const broken = !!v && (brokenIds.has(v.id) || v.src.startsWith('idb:'));
                    return (
                      <div
                        key={it.id}
                        role="button"
                        tabIndex={0}
                        aria-label={v ? `Move ${v.title}` : `Move note: ${it.kind === 'note' ? it.text : ''}`}
                        aria-pressed={isSelected}
                        className={`muse-canvas-item ${it.kind === 'note' ? `muse-note muse-note-${it.color}` : ''} ${isSelected ? 'selected' : ''} ${w < 110 ? 'is-compact' : ''}`}
                        style={{
                          left: it.x,
                          top: it.y,
                          width: w,
                          height: h,
                          zIndex: showHandles ? board.items.length + 2 : idx + 1,
                          transform: rot ? `rotate(${rot}deg)` : undefined,
                          transformOrigin: 'center center',
                          touchAction: panning ? 'auto' : 'none',
                        }}
                        onPointerDown={(e) => handleItemPointerDown(e, it)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={finishPointer}
                        onPointerCancel={finishPointer}
                        onKeyDown={(e) => keyNudge(e, it)}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (e.shiftKey || e.metaKey || e.ctrlKey) return;
                          setSelectedIds([it.id]);
                        }}
                      >
                        {it.kind === 'visual' && v && !broken ? (
                          <>
                            <img src={v.src} alt={v.title} draggable={false} onError={() => markBroken(v.id)} />
                            <span>{v.title}</span>
                          </>
                        ) : it.kind === 'visual' ? (
                          <div className="muse-canvas-missing">
                            <strong>Unavailable image</strong>
                            <small>{v?.title ?? 'Reference removed'}</small>
                          </div>
                        ) : (
                          <p>{it.text}</p>
                        )}
                        {showHandles && (
                          <>
                            <button
                              type="button"
                              className="muse-rotate-handle"
                              aria-label={`Rotate ${v?.title ?? 'note'}`}
                              title="Drag to rotate (Shift snaps 15°)"
                              onPointerDown={(e) => handleRotatePointerDown(e, it)}
                              onPointerMove={handlePointerMove}
                              onPointerUp={finishPointer}
                              onPointerCancel={finishPointer}
                              onClick={(e) => e.stopPropagation()}
                            >
                              ↻
                            </button>
                            <button
                              type="button"
                              className="muse-resize-handle"
                              aria-label={`Resize ${v?.title ?? 'note'}`}
                              title="Drag to resize"
                              onPointerDown={(e) => handleResizePointerDown(e, it)}
                              onPointerMove={handlePointerMove}
                              onPointerUp={finishPointer}
                              onPointerCancel={finishPointer}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </>
                        )}
                      </div>
                    );
                  })}

                  {!board.items.length && (
                    <div className="muse-blank">
                      <h3>Your next direction starts here.</h3>
                      <p>Collect references from Discover or pin a note to begin arranging your moodboard.</p>
                      <div className="muse-blank-actions">
                        <button className="muse-primary" onClick={() => go('discover')}>
                          Find an image
                        </button>
                        <button onClick={() => setDialog({ type: 'new-note' })}>Add a note</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {selectedIds.length > 1 ? (
              <div className="muse-inspector" aria-label="Selected items controls">
                <strong>{selectedIds.length} items selected</strong>
                <div className="muse-layer-controls" role="group" aria-label="Layer order">
                  <button type="button" onClick={() => reorderItem('back')}>
                    Send to back
                  </button>
                  <button type="button" onClick={() => reorderItem('backward')}>
                    Send back
                  </button>
                  <button type="button" onClick={() => reorderItem('forward')}>
                    Bring forward
                  </button>
                  <button type="button" onClick={() => reorderItem('front')}>
                    Bring to front
                  </button>
                </div>
                <button type="button" onClick={() => setSelectedIds([])}>
                  Deselect
                </button>
                <button type="button" className="muse-danger-text" onClick={removeSelected}>
                  Remove {selectedIds.length} items
                </button>
              </div>
            ) : selectedItem ? (
              <div className="muse-inspector" aria-label="Selected item controls">
                <strong>{chosenVisual?.title ?? 'Note'}</strong>
                {selectedItem.kind === 'note' ? (
                  <>
                    <label className="muse-inspector-note">
                      Edit note
                      <textarea
                        value={selectedItem.text}
                        maxLength={240}
                        rows={2}
                        onChange={(e) => updateNote(e.target.value)}
                      />
                    </label>
                    <div className="muse-color-options muse-color-inline" role="group" aria-label="Note color">
                      {(['yellow', 'pink', 'blue'] as const).map((c) => (
                        <button
                          type="button"
                          key={c}
                          aria-label={`${c} note`}
                          aria-pressed={selectedItem.color === c}
                          onClick={() => updateNoteColor(c)}
                          className={`muse-color-${c} ${selectedItem.color === c ? 'chosen' : ''}`}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <label>
                    Image size
                    <input
                      type="range"
                      min="60"
                      max="340"
                      step="10"
                      value={selectedItem.width ?? 220}
                      onChange={(e) => resizeItem(Number(e.target.value))}
                    />
                  </label>
                )}

                <div className="muse-rotate-controls" role="group" aria-label="Rotation">
                  <label>
                    Rotate ({Math.round(selectedItem.rotation ?? 0)}°)
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      step="1"
                      value={Math.round(selectedItem.rotation ?? 0)}
                      onChange={(e) => rotateItem(Number(e.target.value))}
                    />
                  </label>
                  <button type="button" onClick={() => rotateItem((selectedItem.rotation ?? 0) - 15)} aria-label="Rotate left 15 degrees">
                    −15°
                  </button>
                  <button type="button" onClick={() => rotateItem(0)} aria-label="Reset rotation">
                    0°
                  </button>
                  <button type="button" onClick={() => rotateItem((selectedItem.rotation ?? 0) + 15)} aria-label="Rotate right 15 degrees">
                    +15°
                  </button>
                </div>

                <div className="muse-layer-controls" role="group" aria-label="Layer order">
                  <button
                    disabled={selectedIndex <= 0}
                    onClick={() => reorderItem('backward')}
                    title="Send backward"
                  >
                    Send back
                  </button>
                  <button
                    disabled={selectedIndex >= board.items.length - 1}
                    onClick={() => reorderItem('forward')}
                    title="Bring forward"
                  >
                    Bring forward
                  </button>
                  <button
                    disabled={selectedIndex >= board.items.length - 1}
                    onClick={() => reorderItem('front')}
                    title="Bring to front"
                  >
                    Front
                  </button>
                </div>

                <div className="muse-nudge" role="group" aria-label="Move selected item">
                  {[
                    [0, -16, '↑'],
                    [-16, 0, '←'],
                    [16, 0, '→'],
                    [0, 16, '↓'],
                  ].map(([x, y, label]) => (
                    <button
                      key={label}
                      aria-label={`Move ${label}`}
                      onClick={() => moveItem(selectedItem.id, selectedItem.x + Number(x), selectedItem.y + Number(y))}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <label>
                  Move to board
                  <select aria-label="Move to board" value="" onChange={(e) => moveToBoard(e.target.value)}>
                    <option value="">Choose board</option>
                    {boards
                      .filter((b) => b.id !== boardId)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                  </select>
                </label>

                <button className="muse-danger-text" onClick={removeItem}>
                  Remove item
                </button>
              </div>
            ) : null}
          </section>
        )}
      </div>

      {dialog && (
        <div
          className="muse-dialog-cover"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDialog(null);
          }}
        >
          <div
            className="muse-dialog"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={
              dialog.type === 'visual'
                ? 'Visual details'
                : dialog.type === 'save'
                  ? 'Save visual to board'
                  : dialog.type === 'new-board'
                    ? 'Create a board'
                    : dialog.type === 'rename-board'
                      ? 'Rename board'
                      : 'Create a note'
            }
          >
            <div className="muse-dialog-top">
              <span className="muse-eyebrow">
                {dialog.type === 'visual'
                  ? 'Discover / Image details'
                  : dialog.type === 'save'
                    ? 'Collect an idea'
                    : dialog.type === 'new-board'
                      ? 'New board'
                      : dialog.type === 'rename-board'
                        ? 'Board settings'
                        : 'Add a note'}
              </span>
              <button aria-label="Close dialog" onClick={() => setDialog(null)}>
                ×
              </button>
            </div>

            {dialog.type === 'visual' && inspectedVisual ? (
              <div className="muse-visual-detail">
                <div className="muse-visual-detail-image">
                  {brokenIds.has(inspectedVisual.id) || inspectedVisual.src.startsWith('idb:') ? (
                    <div className="muse-broken-frame">
                      <span>Image unavailable</span>
                      <small>Re-import this file to view it again.</small>
                    </div>
                  ) : (
                    <img src={inspectedVisual.src} alt={inspectedVisual.title} />
                  )}
                </div>
                <div className="muse-visual-detail-info">
                  <h3>{inspectedVisual.title}</h3>
                  <p>
                    {inspectedVisual.origin === 'upload'
                      ? 'Personal image stored locally in your browser. Optimized copies are preserved across reloads.'
                      : 'Part of the curated sample inspiration library. Save it to a board to arrange in Studio.'}
                  </p>
                  <dl>
                    <div>
                      <dt>Category</dt>
                      <dd>{inspectedVisual.category}</dd>
                    </div>
                    <div>
                      <dt>Tags</dt>
                      <dd>{inspectedVisual.tags.join(' · ')}</dd>
                    </div>
                    <div>
                      <dt>Source</dt>
                      <dd>{inspectedVisual.credit}</dd>
                    </div>
                  </dl>
                  <div className="muse-detail-actions">
                    <button
                      type="button"
                      className="muse-primary"
                      onClick={() => setDialog({ type: 'save', visualId: inspectedVisual.id })}
                    >
                      + Save to a board
                    </button>
                    {inspectedVisual.origin === 'upload' && (
                      <button
                        type="button"
                        className="muse-danger-text"
                        onClick={() => void removeUpload(inspectedVisual)}
                      >
                        Delete upload
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : dialog.type === 'save' ? (
              <>
                {(() => {
                  const targetVisual = visuals.find((v) => v.id === dialog.visualId);
                  return targetVisual ? (
                    <div className="muse-save-preview">
                      {!brokenIds.has(targetVisual.id) && !targetVisual.src.startsWith('idb:') && (
                        <img src={targetVisual.src} alt="" />
                      )}
                      <div>
                        <strong>{targetVisual.title}</strong>
                        <small>{targetVisual.category}</small>
                      </div>
                    </div>
                  ) : null;
                })()}
                <h3>Save to a board</h3>
                <p>Choose a board for this visual, or create a new one.</p>
                <div className="muse-dialog-boards">
                  {boards.map((b) => {
                    const already = b.items.some((it) => it.kind === 'visual' && it.visualId === dialog.visualId);
                    return (
                      <div className="muse-dialog-board-row" key={b.id}>
                        <button onClick={() => saveVisual(dialog.visualId, b.id, false)}>
                          <span aria-hidden="true">▦</span>
                          <strong>{b.name}</strong>
                          <small>
                            {already ? 'Already on board · ' : ''}
                            {plural(b.items.length, 'item')}
                          </small>
                          <b>{already ? '↗' : '+'}</b>
                        </button>
                        {already && (
                          <button
                            type="button"
                            className="muse-duplicate-chip"
                            onClick={() => saveVisual(dialog.visualId, b.id, true)}
                          >
                            Add copy
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <button
                  className="muse-dialog-link"
                  onClick={() => {
                    setBoardName('');
                    setBoardDescription('');
                    setDialog({ type: 'new-board', visualId: dialog.visualId });
                  }}
                >
                  + Create a new board instead
                </button>
              </>
            ) : dialog.type === 'new-board' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  newBoard(dialog.visualId);
                }}
              >
                <h3>Give it a name.</h3>
                <p>Start a board for a project, mood, or visual direction.</p>
                <label>
                  Board name
                  <input
                    autoFocus
                    maxLength={48}
                    placeholder="e.g. Summer campaign direction"
                    value={boardName}
                    onChange={(e) => setBoardName(e.target.value)}
                  />
                </label>
                <label>
                  Description (optional)
                  <input
                    maxLength={140}
                    placeholder="Short note on what this board explores"
                    value={boardDescription}
                    onChange={(e) => setBoardDescription(e.target.value)}
                  />
                </label>
                <button className="muse-dialog-submit" disabled={!boardName.trim()} type="submit">
                  Create board ↗
                </button>
              </form>
            ) : dialog.type === 'rename-board' && renamingBoard ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  renameBoard();
                }}
              >
                <h3>Edit board details.</h3>
                <p>Give this direction a name and optional note you’ll recognize later.</p>
                <label>
                  Board name
                  <input
                    autoFocus
                    maxLength={48}
                    value={boardName}
                    onChange={(e) => setBoardName(e.target.value)}
                  />
                </label>
                <label>
                  Description (optional)
                  <input
                    maxLength={140}
                    placeholder="Short note on what this board explores"
                    value={boardDescription}
                    onChange={(e) => setBoardDescription(e.target.value)}
                  />
                </label>
                <button className="muse-dialog-submit" disabled={!boardName.trim()} type="submit">
                  Save changes ↗
                </button>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addNote();
                }}
              >
                <h3>Make a note.</h3>
                <p>Pin a thought beside your references.</p>
                <label>
                  Your note
                  <textarea
                    autoFocus
                    maxLength={240}
                    rows={4}
                    value={noteText}
                    placeholder="What’s the idea here?"
                    onChange={(e) => setNoteText(e.target.value)}
                  />
                </label>
                <div className="muse-color-options" role="group" aria-label="Note color">
                  {(['yellow', 'pink', 'blue'] as const).map((c) => (
                    <button
                      type="button"
                      key={c}
                      aria-label={`${c} note`}
                      aria-pressed={noteColor === c}
                      onClick={() => setNoteColor(c)}
                      className={`muse-color-${c} ${noteColor === c ? 'chosen' : ''}`}
                    />
                  ))}
                </div>
                <button className="muse-dialog-submit" disabled={!noteText.trim()} type="submit">
                  Add to canvas ↗
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
