'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { zipSync, strToU8 } from 'fflate';
import { Photo, seedPhotos } from '@/lib/creative-data';
import { deletePhoto, getPhoto, getThumb, isQuotaError, putPhoto, putPhotoBatch } from '@/lib/photo-vault';
import {
  buildManifestCsv,
  buildSessionBackup,
  formatBytes,
  parseSessionBackup,
  sanitizePhotos,
  uniqueFilename,
} from '@/lib/exposure-helpers';
import { analyzeShoot } from '@/lib/exposure-analysis';

type Mode='library'|'review'|'delivery'|'proofing';
type Filter = 'all' | 'picked' | 'rejected' | 'unrated' | 'approved' | 'changes' | 'duplicates' | 'blurry';
type SaveState = 'idle' | 'saved' | 'error';

const KEY = 'exposure-studio-v1';
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']);
const MAX_BATCH = 600;
const MAX_FILE_BYTES = 24 * 1024 * 1024;
const UNDO_LIMIT = 40;
const VIRTUAL_THRESHOLD = 36;

const makeId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const download = (content: Blob, name: string) => {
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
};

const isInProofing = (p: Photo) => p.inProofing ?? p.picked;

export function ExposureApp() {
  const [photos, setPhotos] = useState<Photo[]>(seedPhotos);
  const [mode, setMode] = useState<Mode>('library');
  const [filter, setFilter] = useState<Filter>('all');
  const [minRating, setMinRating] = useState(0);
  const [thumbSize, setThumbSize] = useState(320);
  const [fit, setFit] = useState<'contain' | 'cover'>('contain');
  const [zoom, setZoom] = useState(1);
  const [reviewSelected, setReviewSelected] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareCount, setCompareCount] = useState<2 | 3 | 4>(2);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareZoom, setCompareZoom] = useState(1);
  const [comparePan, setComparePan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [undoStack, setUndoStack] = useState<Photo[][]>([]);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [clientPreview, setClientPreview] = useState(false);
  const [clientIndex, setClientIndex] = useState(0);
  const [proofingOpen, setProofingOpen] = useState(false);
  const [excludeRejected, setExcludeRejected] = useState(true);
  const [batchMode, setBatchMode] = useState(false);
  const [batchIds, setBatchIds] = useState<Set<string>>(() => new Set());
  const [info, setInfo] = useState(false);
  const [sort, setSort] = useState<'original' | 'rating' | 'name' | 'status'>('original');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState(seedPhotos[0].id);
  const [notice, setNotice] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [ready, setReady] = useState(false);
  const [working, setWorking] = useState(false);
  const [importProgress, setImportProgress] = useState('');
  const [importPct, setImportPct] = useState(0);
  const [dropActive, setDropActive] = useState(false);
  const [brokenIds, setBrokenIds] = useState<Set<string>>(() => new Set());
  const [gridMetrics, setGridMetrics] = useState({ width: 1200, top: 0, scrollY: 0, vh: 900 });

  const touchX = useRef(0);
  const panDragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const cancelImportRef = useRef(false);
  const photosRef = useRef(photos);
  photosRef.current = photos;
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const reviewRef = useRef<HTMLElement>(null);
  const filmstripRef = useRef<HTMLDivElement>(null);
  const uploader = useRef<HTMLInputElement>(null);
  const sessionRestoreRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const blobUrls = useRef<Map<string, string>>(new Map());
  const thumbUrls = useRef<Map<string, string>>(new Map());

  const markBroken = useCallback((pId: string) => {
    setBrokenIds((prev) => {
      if (prev.has(pId)) return prev;
      const next = new Set(prev);
      next.add(pId);
      return next;
    });
  }, []);

  const announce = useCallback((msg: string) => {
    setAnnouncement(msg);
  }, []);

  const active =
    mode === 'review' && reviewSelected
      ? (photos.find((p) => p.id === activeId && p.picked) ?? photos.find((p) => p.picked))
      : (photos.find((p) => p.id === activeId) ?? photos[0]);

  const analysis = useMemo(() => analyzeShoot(photos), [photos]);

  const counts = useMemo(
    () => ({
      total: photos.length,
      picks: photos.filter(p=>p.picked).length,
      rejected: photos.filter((p) => p.rejected).length,
      unrated: photos.filter((p) => p.rating === 0).length,
      reviewed: photos.filter((p) => p.rating > 0).length,
      duplicates: analysis.duplicatePhotoIds.size,
      blurry: analysis.blurFlags.size,
      proofing: photos.filter((p) => isInProofing(p)).length,
      approved: photos.filter((p) => p.review === 'approved').length,
      revisions: photos.filter((p) => p.review === 'revisions').length,
      pending: photos.filter((p) => isInProofing(p) && p.review === 'pending').length,
      exportCount: photos.filter((p) => p.picked && (!excludeRejected || !p.rejected)).length,
      exportBytes: photos
        .filter((p) => p.picked && (!excludeRejected || !p.rejected))
        .reduce((sum, p) => sum + (p.size ?? 0), 0),
    }),
    [photos, excludeRejected, analysis]
  );

  const visible = useMemo(() => {
    const query = search.toLowerCase().trim();
    const list = photos.filter((p) => {
      if (filter === 'picked' && !p.picked) return false;
      if (filter === 'rejected' && !p.rejected) return false;
      if (filter === 'unrated' && p.rating !== 0) return false;
      if (filter === 'approved' && p.review !== 'approved') return false;
      if (filter === 'changes' && p.review !== 'revisions') return false;
      if (filter === 'duplicates' && !analysis.duplicatePhotoIds.has(p.id)) return false;
      if (filter === 'blurry' && !analysis.blurFlags.has(p.id)) return false;
      if (minRating > 0 && p.rating < minRating) return false;
      return `${p.name} ${p.caption} ${p.comment} ${p.exif?.lens ?? ''} ${p.exif?.camera ?? ''}`.toLowerCase().includes(query);
    });
    const statusOrder = (p: Photo) => (p.picked ? 0 : p.rejected ? 3 : p.review === 'approved' ? 1 : 2);
    return list.sort((a, b) =>
      sort === 'rating'
        ? b.rating - a.rating
        : sort === 'name'
          ? a.name.localeCompare(b.name)
          : sort === 'status'
            ? statusOrder(a) - statusOrder(b)
            : 0
    );
  }, [photos, filter, minRating, search, sort, analysis]);

  const focusPhotos = reviewSelected ? photos.filter((p) => p.picked) : visible.length ? visible : photos;
  const proofingPhotos = useMemo(() => photos.filter((p) => isInProofing(p)), [photos]);
  const selectedExportPhotos = useMemo(
    () => photos.filter((p) => p.picked && (!excludeRejected || !p.rejected)),
    [photos, excludeRejected]
  );

  // Track container width & scroll for smooth 500-photo row virtualization
  useEffect(() => {
    if (mode !== 'library') return;
    const measure = () => {
      const el = gridContainerRef.current;
      const top = el ? el.getBoundingClientRect().top + window.scrollY : 0;
      const width = el ? el.clientWidth : Math.max(320, window.innerWidth - 48);
      setGridMetrics({ width, top, scrollY: window.scrollY, vh: window.innerHeight });
    };
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [mode, visible.length, thumbSize]);

  // Restore saved metadata + real IndexedDB blobs/thumbnails safely (backward-compatible)
  useEffect(() => {
    let canceled = false;
    const urls = blobUrls.current;
    const tUrls = thumbUrls.current;
    (async () => {
      let restored: Photo[] = seedPhotos;
      let metadataInvalid = false;
      try {
        const saved = localStorage.getItem(KEY);
        if (saved) {
          const sanitized = sanitizePhotos(JSON.parse(saved));
          if (sanitized) restored = sanitized;
          else metadataInvalid = true;
        }
      } catch {
        metadataInvalid = true;
      }
      if (metadataInvalid && !canceled) {
        setNotice('Saved metadata could not be read. Sample collection restored.');
      }
      const oldSamples = restored.some((p) => p.source === 'demo' && !p.src.startsWith('/editorial/'));
      if (oldSamples) {
        restored = [...restored.filter((p) => p.source === 'upload'), ...seedPhotos];
        if (!canceled) setNotice('Sample collection refreshed. Your original uploads are unchanged.');
      }
      const results = await Promise.all(
        restored.map(async (p) => {
          if (p.source === 'demo') return p;
          try {
            const thumb = p.hasThumb ? await getThumb(p.id) : null;
            const blob = thumb ? null : await getPhoto(p.id);
            if (thumb) {
              const tUrl = URL.createObjectURL(thumb);
              tUrls.set(p.id, tUrl);
              return { ...p, src: '', thumbSrc: tUrl };
            }
            if (blob) {
              const url = URL.createObjectURL(blob);
              urls.set(p.id, url);
              return { ...p, src: url, size: p.size ?? blob.size };
            }
          } catch {
            // Blob missing/unavailable — drop gracefully without crashing library
          }
          return null;
        })
      );
      if (!canceled) {
        const available = results.filter((p): p is Photo => !!p);
        setPhotos(available.length ? available : seedPhotos);
        setSaveState('saved');
        setReady(true);
      }
    })();
    return () => {
      canceled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
      tUrls.forEach((u) => URL.revokeObjectURL(u));
      tUrls.clear();
    };
  }, []);

  // Lazily hydrate full-resolution original blob from IndexedDB when opening Review/Compare/Client preview
  const ensureOriginalUrl = useCallback(async (photo: Photo): Promise<string> => {
    if (photo.source === 'demo' || photo.src) return photo.src;
    const cached = blobUrls.current.get(photo.id);
    if (cached) return cached;
    try {
      const blob = await getPhoto(photo.id);
      if (!blob) return photo.thumbSrc ?? '';
      const url = URL.createObjectURL(blob);
      blobUrls.current.set(photo.id, url);
      setPhotos((prev) => prev.map((p) => (p.id === photo.id ? { ...p, src: url, size: p.size ?? blob.size } : p)));
      return url;
    } catch {
      return photo.thumbSrc ?? '';
    }
  }, []);

  useEffect(() => {
    if (mode !== 'review' && !(mode === 'proofing' && clientPreview)) return;
    if (active && active.source === 'upload' && !active.src) void ensureOriginalUrl(active);
    if (compareMode) {
      for (const cid of compareIds) {
        const target = photosRef.current.find((p) => p.id === cid);
        if (target && target.source === 'upload' && !target.src) void ensureOriginalUrl(target);
      }
    }
  }, [mode, clientPreview, active, compareMode, compareIds, ensureOriginalUrl]);

  // Synchronous metadata autosave so rapid reloads never lose the last decision
  useEffect(() => {
    if (!ready) return;
    try {
      const metadata = photos.map((p) => (p.source === 'upload' ? { ...p, src: '', thumbSrc: undefined } : p));
      localStorage.setItem(KEY, JSON.stringify(metadata));
      setSaveState('saved');
    } catch (err) {
      setSaveState('error');
      setNotice(
        isQuotaError(err)
          ? 'Browser storage is full — metadata could not be saved. Back up your session JSON and remove unused uploads.'
          : 'Your browser could not save image metadata. Back up your session to keep a record.'
      );
    }
  }, [photos, ready]);

  useEffect(() => {
    if (!photos.some((p) => p.id === activeId) && photos[0]) setActiveId(photos[0].id);
  }, [photos, activeId]);

  useEffect(() => {
    if (clientIndex >= proofingPhotos.length && proofingPhotos.length > 0) {
      setClientIndex(proofingPhotos.length - 1);
    }
  }, [clientIndex, proofingPhotos.length]);

  // Close More menu on Escape or click outside
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current?.open && e.target instanceof Node && !menuRef.current.contains(e.target)) {
        menuRef.current.open = false;
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuRef.current?.open) {
        menuRef.current.open = false;
        menuRef.current.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Auto-scroll active filmstrip thumbnail into view
  useEffect(() => {
    if (mode !== 'review') return;
    const current = filmstripRef.current?.querySelector<HTMLElement>('[aria-current="true"]');
    current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeId, mode]);

  const pushUndo = useCallback((snapshot: Photo[]) => {
    setUndoStack((prev) => [...prev.slice(-(UNDO_LIMIT - 1)), snapshot]);
  }, []);

  const undoAction = useCallback(() => {
    setUndoStack((prev) => {
      const last = prev.at(-1);
      if (!last) return prev;
      setPhotos(last);
      setNotice('Undid last change.');
      announce('Undid last change.');
      return prev.slice(0, -1);
    });
  }, [announce]);

  const mutate = useCallback(
    (pId: string, changes: Partial<Photo>, feedback?: string) => {
      pushUndo(photosRef.current);
      setPhotos((prev) => prev.map((p) => (p.id === pId ? { ...p, ...changes } : p)));
      if (feedback) announce(feedback);
    },
    [announce, pushUndo]
  );

  const shift = useCallback(
    (step: number) => {
      if (!focusPhotos.length) return;
      const i = focusPhotos.findIndex((p) => p.id === active?.id);
      const nextIdx = (i + step + focusPhotos.length) % focusPhotos.length;
      const nextPhoto = focusPhotos[nextIdx];
      if (nextPhoto) {
        setActiveId(nextPhoto.id);
        setZoom(1);
        setComparePan({ x: 0, y: 0 });
        announce(`${nextPhoto.name} (${nextIdx + 1} of ${focusPhotos.length})`);
      }
    },
    [focusPhotos, active?.id, announce]
  );

  const togglePick = useCallback(
    (p: Photo) => {
      const next = !p.picked;
      mutate(
        p.id,
        { picked: next, ...(next ? { rejected: false } : {}) },
        next ? `Selected ${p.name}` : `Removed ${p.name} from selection`
      );
      if (mode === 'review' && autoAdvance && next) shift(1);
    },
    [mutate, mode, autoAdvance, shift]
  );

  const toggleReject = useCallback(
    (p: Photo) => {
      const next = !p.rejected;
      mutate(
        p.id,
        { rejected: next, ...(next ? { picked: false } : {}) },
        next ? `Rejected ${p.name}` : `Restored ${p.name}`
      );
      if (mode === 'review' && autoAdvance && next) shift(1);
    },
    [mutate, mode, autoAdvance, shift]
  );

  const setRating = useCallback(
    (p: Photo, rating: number) => {
      const safe = Math.max(0, Math.min(5, rating));
      mutate(
        p.id,
        { rating: safe },
        safe ? `Rated ${p.name} ${safe} star${safe === 1 ? '' : 's'}` : `Cleared rating for ${p.name}`
      );
      if (mode === 'review' && autoAdvance && safe > 0) shift(1);
    },
    [mutate, mode, autoAdvance, shift]
  );

  const toggleProofing = useCallback(
    (p: Photo) => {
      const next = !isInProofing(p);
      mutate(p.id, { inProofing: next }, next ? `Added ${p.name} to proofing` : `Removed ${p.name} from proofing`);
    },
    [mutate]
  );

  const openCompareMode = useCallback(
    (desiredCount?: 2 | 3 | 4) => {
      if (!active) return;
      const count = desiredCount ?? compareCount;
      setCompareCount(count);
      const others = focusPhotos.filter((p) => p.id !== active.id).slice(0, count - 1).map((p) => p.id);
      setCompareIds([active.id, ...others]);
      setCompareZoom(1);
      setComparePan({ x: 0, y: 0 });
      setCompareMode(true);
    },
    [active, compareCount, focusPhotos]
  );

  // Keyboard culling shortcuts (never hijacks typing inside inputs/textareas/selects)
  useEffect(() => {
    if (mode !== 'review') return;
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      if (e.key === 'Escape') {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
        } else if (compareMode) {
          setCompareMode(false);
        } else {
          setMode('library');
          setZoom(1);
        }
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undoAction();
        return;
      }
      if (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'u') {
        e.preventDefault();
        undoAction();
        return;
      }
      if (e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setAutoAdvance((v) => {
          const next = !v;
          announce(next ? 'Auto-advance enabled' : 'Auto-advance disabled');
          return next;
        });
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        shift(1);
      }
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        shift(-1);
      }
      if (active) {
        if (/^[1-5]$/.test(e.key)) {
          e.preventDefault();
          setRating(active, Number(e.key));
        } else if (e.key === '0') {
          e.preventDefault();
          setRating(active, 0);
        } else if (['p', 'f'].includes(e.key.toLowerCase())) {
          e.preventDefault();
          togglePick(active);
        } else if (e.key.toLowerCase() === 'x') {
          e.preventDefault();
          toggleReject(active);
        } else if (e.key.toLowerCase() === 'c') {
          e.preventDefault();
          if (compareMode) setCompareMode(false);
          else openCompareMode();
        }
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [mode, active, compareMode, shortcutsOpen, shift, setRating, togglePick, toggleReject, undoAction, announce, openCompareMode]);

  // Focus trap & scroll lock inside Review dialog
  useEffect(() => {
    if (mode !== 'review') return;
    const previous = document.activeElement as HTMLElement | null;
    const scroll = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = () =>
      Array.from(reviewRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled),textarea,select') ?? []).filter(
        (e) => e.getClientRects().length
      );
    controls()[0]?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const items = controls();
      const first = items[0];
      const last = items.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener('keydown', trap);
    return () => {
      document.body.style.overflow = scroll;
      window.removeEventListener('keydown', trap);
      previous?.focus();
    };
  }, [mode]);

  const startReview = (selectedOnly = false) => {
    const list = selectedOnly ? photos.filter((p) => p.picked) : visible.length ? visible : photos;
    if (!list.length) return;
    setReviewSelected(selectedOnly);
    setCompareMode(false);
    setShortcutsOpen(false);
    setActiveId(list[0].id);
    setZoom(1);
    setMode('review');
  };

  const trySampleRef = useRef<() => void>(() => {});
  trySampleRef.current = () => {
    setFilter('all');
    setMinRating(0);
    setSearch('');
    setMode('library');
    const demoFirst = photosRef.current.find((p) => p.source === 'demo') ?? photosRef.current[0];
    if (demoFirst) setActiveId(demoFirst.id);
    setNotice('Showing sample photos in Library — click any frame to rate (1–5), Pick (P), or Reject (X). Your own uploads were kept.');
  };
  useEffect(() => {
    const handler = (event: Event) => {
      const slug = (event as CustomEvent<{ slug?: string }>).detail?.slug;
      if (slug === 'exposure') trySampleRef.current();
    };
    window.addEventListener('portfolio:try-sample', handler);
    return () => window.removeEventListener('portfolio:try-sample', handler);
  }, []);

  const doImport = async (fileList: FileList | File[] | null) => {
    if (!fileList?.length) return;
    const all = Array.from(fileList);
    const typed = all.filter((f) => ALLOWED_TYPES.has(f.type) || /\.(jpe?g|png|webp|avif|gif)$/i.test(f.name));
    const allowed = typed.slice(0, MAX_BATCH);
    if (!allowed.length) {
      setNotice('The browser could not store those files. Choose JPG, PNG, WebP, AVIF or GIF photographs.');
      if (uploader.current) uploader.current.value = '';
      return;
    }

    cancelImportRef.current = false;
    setWorking(true);
    setImportPct(0);
    setImportProgress(`Importing 0 of ${allowed.length}…`);
    const existingNames = new Set(photosRef.current.map((p) => p.name.toLowerCase()));
    const total = allowed.length;
    let importedCount = 0;
    let skippedOversize = 0;
    let skippedCorrupt = 0;
    let quotaHit = false;
    const skippedUnsupported = all.length - typed.length + Math.max(0, typed.length - MAX_BATCH);

    // Spawn a small Web Worker pool so 500 JPEGs decode + generate thumbnails off the main thread
    const poolSize = typeof Worker !== 'undefined' ? Math.max(1, Math.min(4, navigator.hardwareConcurrency || 4, total)) : 0;
    const workers: Worker[] = [];
    for (let w = 0; w < poolSize; w += 1) {
      try {
        workers.push(new Worker('/exposure-worker.js'));
      } catch {
        break;
      }
    }

    const processWithWorker = (worker: Worker, pId: string, file: File) =>
      new Promise<{
        ok: boolean;
        width?: number;
        height?: number;
        exif?: Photo['exif'];
        thumbBlob?: Blob | null;
        dhash?: string;
        sharpness?: number;
      }>((resolve) => {
        const handler = (ev: MessageEvent) => {
          if (ev.data?.id !== pId) return;
          worker.removeEventListener('message', handler);
          resolve(ev.data);
        };
        worker.addEventListener('message', handler);
        worker.postMessage({ id: pId, file });
      });

    const processMainThread = async (
      file: File
    ): Promise<{
      ok: boolean;
      width?: number;
      height?: number;
      exif?: Photo['exif'];
      thumbBlob?: Blob | null;
      dhash?: string;
      sharpness?: number;
    }> => {
      const bitmap = await createImageBitmap(file);
      const width = bitmap.width;
      const height = bitmap.height;
      bitmap.close();
      return { ok: true, width, height, thumbBlob: null };
    };

    try {
      let nextIdx = 0;
      const pendingDb: { id: string; original: Blob; thumb?: Blob | null }[] = [];
      const pendingPhotos: Photo[] = [];

      const flushChunk = async () => {
        if (!pendingDb.length) return;
        const dbBatch = pendingDb.splice(0, pendingDb.length);
        const uiBatch = pendingPhotos.splice(0, pendingPhotos.length);
        try {
          await putPhotoBatch(dbBatch);
          importedCount += uiBatch.length;
          setPhotos((prev) => [...uiBatch, ...prev]);
        } catch (err) {
          for (const p of uiBatch) {
            if (p.thumbSrc) {
              URL.revokeObjectURL(p.thumbSrc);
              thumbUrls.current.delete(p.id);
            }
          }
          if (isQuotaError(err)) {
            quotaHit = true;
            setSaveState('error');
          } else {
            skippedCorrupt += uiBatch.length;
          }
        }
      };

      const runSlot = async (worker: Worker | null) => {
        while (!cancelImportRef.current && !quotaHit) {
          const i = nextIdx++;
          if (i >= total) break;
          const file = allowed[i];
          if (file.size > MAX_FILE_BYTES) {
            skippedOversize++;
            continue;
          }
          try {
            const pId = makeId();
            const res = worker ? await processWithWorker(worker, pId, file) : await processMainThread(file);
            if (!res.ok || !res.width || !res.height) {
              skippedCorrupt++;
              continue;
            }
            const hasThumb = Boolean(res.thumbBlob);
            let thumbSrc: string | undefined;
            let src = '';
            if (res.thumbBlob) {
              thumbSrc = URL.createObjectURL(res.thumbBlob);
              thumbUrls.current.set(pId, thumbSrc);
            } else {
              src = URL.createObjectURL(file);
              blobUrls.current.set(pId, src);
            }
            const safeName = uniqueFilename(file.name, existingNames);
            pendingDb.push({ id: pId, original: file, thumb: res.thumbBlob });
            pendingPhotos.push({
              id: pId,
              name: safeName,
              src,
              thumbSrc,
              hasThumb,
              source: 'upload',
              width: res.width,
              height: res.height,
              size: file.size,
              rating: 0,
              picked: false,
              rejected: false,
              review: 'pending',
              caption: safeName.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
              comment: '',
              ...(res.exif ? { exif: res.exif } : {}),
              ...(res.dhash ? { dhash: res.dhash } : {}),
              ...(typeof res.sharpness === 'number' ? { sharpness: res.sharpness } : {}),
            });
            const done = Math.min(total, i + 1);
            if (pendingDb.length >= 25 || done === total) {
              await flushChunk();
            }
            if (done % 5 === 0 || done === total) {
              setImportPct(Math.round((done / total) * 100));
              setImportProgress(`Importing ${done} of ${total}…`);
            }
          } catch {
            skippedCorrupt++;
          }
        }
      };

      await Promise.all(workers.length ? workers.map((w) => runSlot(w)) : [runSlot(null)]);
      await flushChunk();

      if (importedCount > 0) {
        setFilter('all');
        setMinRating(0);
        setSearch('');
        setMode('library');
      }

      const notes: string[] = [];
      if (quotaHit) {
        notes.push(
          `Browser storage is full — stopped after saving ${importedCount} photo${importedCount === 1 ? '' : 's'}. Export originals or back up your session JSON.`
        );
      } else if (cancelImportRef.current) {
        notes.push(`Import canceled after ${importedCount} photo${importedCount === 1 ? '' : 's'}.`);
      } else if (importedCount) {
        notes.push(`${importedCount} photo${importedCount === 1 ? '' : 's'} imported into your local workspace.`);
      }
      if (skippedCorrupt) notes.push(`${skippedCorrupt} file${skippedCorrupt === 1 ? '' : 's'} could not store or decode.`);
      if (skippedOversize) notes.push(`${skippedOversize} skipped (> 24 MB).`);
      if (skippedUnsupported > 0) notes.push(`${skippedUnsupported} unsupported or over batch limit (${MAX_BATCH}).`);
      setNotice(notes.join(' ') || 'The browser could not store those images. Try JPG, PNG, or WebP files under 24 MB.');
    } finally {
      workers.forEach((w) => w.terminate());
      setWorking(false);
      setImportProgress('');
      setImportPct(0);
      cancelImportRef.current = false;
      if (uploader.current) uploader.current.value = '';
    }
  };

  const applyBatch = (changes: Partial<Photo>, label: string) => {
    if (!batchIds.size) return;
    pushUndo(photosRef.current);
    setPhotos((prev) => prev.map((p) => (batchIds.has(p.id) ? { ...p, ...changes } : p)));
    setNotice(`${label} (${batchIds.size} photo${batchIds.size === 1 ? '' : 's'}).`);
    announce(`${label} for ${batchIds.size} photos.`);
  };

  const exportSessionBackup = () => {
    download(
      new Blob([buildSessionBackup(photos)], { type: 'application/json;charset=utf-8' }),
      'exposure-session-backup.json'
    );
    if (menuRef.current) menuRef.current.open = false;
    setNotice('Exported session backup (JSON). Original image files remain in IndexedDB.');
  };

  const restoreSessionBackup = async (file: File | undefined) => {
    if (!file) return;
    try {
      const result = parseSessionBackup(await file.text());
      if (!result.ok) {
        setNotice(result.error);
        return;
      }
      pushUndo(photosRef.current);
      const byId = new Map(photosRef.current.map((p) => [p.id, p]));
      const byNameSize = new Map(photosRef.current.map((p) => [`${p.name.toLowerCase()}:${p.size ?? 0}`, p]));
      let matched = 0;
      const updates = new Map<string, Partial<Photo>>();
      for (const saved of result.photos) {
        const local = byId.get(saved.id) ?? byNameSize.get(`${saved.name.toLowerCase()}:${saved.size ?? 0}`);
        if (!local) continue;
        matched++;
        updates.set(local.id, {
          rating: saved.rating,
          picked: saved.picked,
          rejected: saved.rejected,
          inProofing: saved.inProofing,
          review: saved.review,
          caption: saved.caption,
          comment: saved.comment,
          ...(saved.exif ? { exif: saved.exif } : {}),
        });
      }
      if (updates.size) {
        setPhotos((prev) => prev.map((p) => (updates.has(p.id) ? { ...p, ...updates.get(p.id) } : p)));
      }
      setNotice(`Restored curation metadata for ${matched} matching photo${matched === 1 ? '' : 's'} from backup.`);
    } catch {
      setNotice('Could not read that backup JSON file.');
    } finally {
      if (sessionRestoreRef.current) sessionRestoreRef.current.value = '';
      if (menuRef.current) menuRef.current.open = false;
    }
  };

  const toggleBatchId = (pId: string) => {
    setBatchIds((prev) => {
      const next = new Set(prev);
      if (next.has(pId)) next.delete(pId);
      else next.add(pId);
      return next;
    });
  };

  const removeImported = async () => {
    if (!active || active.source !== 'upload') return;
    const proofNote = isInProofing(active) ? ' It will also be removed from the proofing collection.' : '';
    if (!window.confirm(`Remove ${active.name} from this browser workspace?${proofNote}`)) return;
    setWorking(true);
    try {
      await deletePhoto(active.id);
      const url = blobUrls.current.get(active.id);
      if (url) {
        URL.revokeObjectURL(url);
        blobUrls.current.delete(active.id);
      }
      setPhotos((prev) => prev.filter((p) => p.id !== active.id));
      setBatchIds((prev) => {
        const next = new Set(prev);
        next.delete(active.id);
        return next;
      });
      setNotice(`Removed ${active.name} from local storage.`);
    } catch {
      setNotice('Could not remove this image from browser storage.');
    } finally {
      setWorking(false);
    }
  };

  const resetSession = async () => {
    if (!window.confirm('Reset ratings, selections, proofing notes, and uploaded images to the demo state? This cannot be undone.')) return;
    setWorking(true);
    try {
      await Promise.all(photos.filter((p) => p.source === 'upload').map((p) => deletePhoto(p.id)));
      blobUrls.current.forEach((u) => URL.revokeObjectURL(u));
      blobUrls.current.clear();
      localStorage.removeItem(KEY);
      setPhotos(seedPhotos);
      setActiveId(seedPhotos[0].id);
      setFilter('all');
      setMinRating(0);
      setSearch('');
      setBatchIds(new Set());
      setBatchMode(false);
      setClientPreview(false);
      setMode('library');
      setNotice('Demo workspace restored.');
    } catch {
      setNotice('Could not fully reset local image storage.');
    } finally {
      setWorking(false);
      if (menuRef.current) menuRef.current.open = false;
    }
  };

  const exportCsv = () => {
    download(new Blob([buildManifestCsv(photos, excludeRejected)], { type: 'text/csv;charset=utf-8' }), 'exposure-review-manifest.csv');
    if (menuRef.current) menuRef.current.open = false;
    setNotice('Exported review manifest (CSV).');
  };

  const exportPicks = async () => {
    const picks = selectedExportPhotos;
    if (!picks.length) {
      setNotice('Select at least one photograph before exporting a ZIP.');
      return;
    }
    setWorking(true);
    setNotice(`Preparing ${picks.length} selected original${picks.length === 1 ? '' : 's'}…`);
    try {
      const files: Record<string, Uint8Array> = {
        'manifest.csv': strToU8(buildManifestCsv(photos, excludeRejected)),
        'READ_ME.txt': strToU8(
          'EXPOSURE — LOCAL DELIVERY PACKAGE\n' +
            'Selected original image files and the complete local review manifest.\n' +
            'Demo sample imagery is not client work. Uploaded images remain private to this browser until exported.\n'
        ),
      };
      const usedNames = new Set<string>();
      const missing: string[] = [];
      let included = 0;

      for (let i = 0; i < picks.length; i++) {
        const p = picks[i];
        const blob =
          p.source === 'upload'
            ? await getPhoto(p.id)
            : await fetch(p.src).then((r) => {
                if (!r.ok) throw new Error(`Could not load demo asset for ${p.name}.`);
                return r.blob();
              });
        if (!blob) {
          missing.push(p.name);
          continue;
        }
        const safeBase = uniqueFilename(p.name.replace(/[^a-zA-Z0-9_.-]/g, '_'), usedNames);
        const ext = p.name.split('.').pop()?.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'jpg';
        const fileName = `selected/${String(included + 1).padStart(2, '0')}-${safeBase}`;
        files[fileName.endsWith(`.${ext}`) ? fileName : `${fileName}.${ext}`] = new Uint8Array(await blob.arrayBuffer());
        included++;
      }

      if (!included) {
        throw new Error(`No original files could be read (${missing.join(', ')}).`);
      }

      const zip = zipSync(files, { level: 2 });
      download(new Blob([new Uint8Array(zip)], { type: 'application/zip' }), 'exposure-selected-photos.zip');
      setNotice(
        missing.length
          ? `${included} image${included === 1 ? '' : 's'} exported. Missing original for: ${missing.join(', ')}.`
          : `${included} selected image${included === 1 ? '' : 's'} packaged for download.`
      );
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Export failed. Please try again.');
    } finally {
      setWorking(false);
    }
  };

  const comparePhotos = useMemo(() => {
    if (!compareMode || !active) return [] as Photo[];
    const list: Photo[] = [];
    for (const id of compareIds) {
      const found = photos.find((p) => p.id === id);
      if (found && !list.some((x) => x.id === found.id)) list.push(found);
    }
    if (!list.length) list.push(active);
    for (const p of focusPhotos) {
      if (list.length >= compareCount) break;
      if (!list.some((x) => x.id === p.id)) list.push(p);
    }
    return list.slice(0, compareCount);
  }, [compareMode, compareIds, compareCount, active, photos, focusPhotos]);

  const activeClientPhoto = proofingPhotos[clientIndex] ?? proofingPhotos[0];

  // Virtual row window for large libraries (500+ photos render only visible rows + overscan)
  const useVirtual = visible.length > VIRTUAL_THRESHOLD;
  const gridGap = 16;
  const vCols = Math.max(1, Math.floor((gridMetrics.width + gridGap) / (thumbSize + gridGap)));
  const vCardW = (gridMetrics.width - gridGap * (vCols - 1)) / vCols;
  const vRowH = Math.round(vCardW * 0.78) + 64 + gridGap;
  const vTotalRows = Math.ceil(visible.length / vCols);
  const relScrollTop = Math.max(0, gridMetrics.scrollY - gridMetrics.top);
  const vStartRow = useVirtual ? Math.max(0, Math.floor(relScrollTop / vRowH) - 2) : 0;
  const vEndRow = useVirtual ? Math.min(vTotalRows, Math.ceil((relScrollTop + gridMetrics.vh) / vRowH) + 2) : vTotalRows;
  const vItems = useVirtual ? visible.slice(vStartRow * vCols, vEndRow * vCols) : visible;

  const statusBadge = (p: Photo) => {
    const bits: string[] = [];
    if (p.rating > 0) bits.push(`★${p.rating}`);
    if (p.rejected) bits.push('Rejected');
    if (p.review === 'approved') bits.push('Approved');
    else if (p.review === 'revisions') bits.push('Revisions');
    return bits.join(' · ');
  };

  return (
    <div
      className="xp-app"
      aria-label="Exposure photography workspace"
      aria-busy={working}
      onDragOver={(e) => {
        if (mode !== 'library') return;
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
        if (mode !== 'library') return;
        if (e.dataTransfer.files?.length) {
          e.preventDefault();
          void doImport(e.dataTransfer.files);
        }
      }}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <header className="xp-header">
        <strong className="xp-wordmark">
          exposure<span>.</span>
        </strong>
        <span className="xp-collection">
          Street studies <small>Sample collection · local-only</small>
        </span>
        <span className={`xp-save-status xp-save-${saveState}`} aria-live="polite">
          <i aria-hidden="true" />
          {saveState === 'error' ? 'Unable to save' : 'Saved locally'}
        </span>
        <span className="xp-count">{counts.picks} selected</span>
        <button className="xp-primary" onClick={() => uploader.current?.click()} disabled={working}>
          {importProgress || (working ? 'Working…' : 'Import Photos')}
        </button>
      </header>

      <input
        className="sr-only"
        type="file"
        ref={uploader}
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        multiple
        aria-label="Import photos"
        onChange={(e) => void doImport(e.target.files)}
      />
      <input
        className="sr-only"
        type="file"
        ref={sessionRestoreRef}
        accept="application/json,.json"
        aria-label="Restore session backup JSON"
        onChange={(e) => void restoreSessionBackup(e.target.files?.[0])}
      />

      {dropActive && (
        <div className="xp-drop-overlay" aria-hidden="true">
          <div>
            <strong>Drop photographs to import</strong>
            <p>JPEG, PNG, WebP, AVIF, or GIF · Max 24 MB each · Stored locally in IndexedDB</p>
          </div>
        </div>
      )}

      <nav className="xp-nav" aria-label="Exposure stages">
        <button aria-current={mode === 'library' ? 'page' : undefined} onClick={() => setMode('library')}>
          Library
        </button>
        <button aria-current={mode === 'review' ? 'page' : undefined} onClick={() => startReview()}>
          Review
        </button>
        <button
          aria-current={mode === 'proofing' ? 'page' : undefined}
          onClick={() => {
            setClientPreview(false);
            setMode('proofing');
          }}
        >
          Proofing{counts.proofing > 0 ? ` (${counts.proofing})` : ''}
        </button>
        <button aria-current={mode === 'delivery' ? 'page' : undefined} onClick={() => setMode('delivery')}>
          Delivery{counts.picks > 0 ? ` (${counts.picks})` : ''}
        </button>
        <details className="product-menu" ref={menuRef}>
          <summary>More</summary>
          <div>
            <button onClick={exportCsv}>Download review notes (CSV)</button>
            <button onClick={exportSessionBackup}>Back up session (JSON)</button>
            <button
              onClick={() => {
                if (menuRef.current) menuRef.current.open = false;
                sessionRestoreRef.current?.click();
              }}
            >
              Restore session (JSON)
            </button>
            <button onClick={() => void resetSession()} disabled={working}>
              Restore sample collection
            </button>
            <p>
              Original uploads stay only in this browser (IndexedDB). Clearing site data removes them. Client
              approvals are a local preview, with no sharing links or emails. Sample street photography by Shimon Aoki
              and ayumi kubo on Unsplash; not Daven’s work.
            </p>
            <a href="/docs/image-credits.txt" target="_blank" rel="noopener noreferrer">
              Image credits ↗
            </a>
          </div>
        </details>
      </nav>

      {working && importProgress && (
        <div
          className="xp-import-progress"
          role="progressbar"
          aria-label={importProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={importPct}
        >
          <div className="xp-import-head">
            <strong>{importProgress}</strong>
            <span>{importPct}%</span>
            <button type="button" onClick={() => { cancelImportRef.current = true; }}>
              Cancel
            </button>
          </div>
          <div className="xp-import-track">
            <div className="xp-import-fill" style={{ width: `${importPct}%` }} />
          </div>
        </div>
      )}
      {notice && (
        <div className="xp-status" role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}
      {!ready && (
        <p className="xp-status" role="status">
          Restoring your collection…
        </p>
      )}

      {/* ── 1. LIBRARY ── */}
      {mode === 'library' && (
        <>
          <div className="xp-toolbar">
            <div className="xp-filters" role="group" aria-label="Filter photographs">
              {(
                [
                  ['all', 'All Photos'],
                  ['picked', 'Favorites'],
                  ['unrated', 'Unrated'],
                  ['rejected', 'Rejected'],
                  ['approved', 'Approved'],
                  ['changes', 'Revisions'],
                  ...(counts.duplicates > 0 ? [['duplicates', `Duplicates (${counts.duplicates})`] as const] : []),
                  ...(counts.blurry > 0 ? [['blurry', `Soft focus? (${counts.blurry})`] as const] : []),
                ] as readonly (readonly [Filter, string])[]
              ).map(([value, label]) => (
                <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>
                  {label}
                </button>
              ))}
            </div>
            <div className="xp-toolbar-right">
              <button disabled={!undoStack.length} onClick={undoAction} title="Undo last change (Z)">
                Undo
              </button>
              <button
                aria-pressed={batchMode}
                onClick={() => {
                  setBatchMode((v) => !v);
                  setBatchIds(new Set());
                }}
              >
                {batchMode ? 'Done selecting' : 'Select multiple'}
              </button>
              <button className="xp-primary" onClick={() => startReview(true)} disabled={!counts.picks}>
                Review Selected
              </button>
            </div>
          </div>

          {!batchMode && (
            <p className="xp-contextual-hint">
              {counts.total === 0
                ? 'Import photos (JPG, PNG, WebP) to begin your review.'
                : 'Select any photograph to open full-size Review (arrows navigate, 1–5 rate, P pick, X reject), or use Favorites to cull quickly.'}
            </p>
          )}
          {batchMode && (
            <div className="xp-batch-bar" role="region" aria-label="Batch actions">
              <span>{batchIds.size} marked</span>
              <button onClick={() => setBatchIds(new Set(visible.map((p) => p.id)))}>Select visible</button>
              <button disabled={!batchIds.size} onClick={() => applyBatch({ picked: true, rejected: false }, 'Picked')}>
                Pick
              </button>
              <button disabled={!batchIds.size} onClick={() => applyBatch({ picked: false }, 'Unpicked')}>
                Unpick
              </button>
              <button disabled={!batchIds.size} onClick={() => applyBatch({ rejected: true, picked: false }, 'Rejected')}>
                Reject
              </button>
              <button disabled={!batchIds.size} onClick={() => applyBatch({ inProofing: true }, 'Added to proofing')}>
                Add to proofing
              </button>
              <select
                aria-label="Apply rating to marked photos"
                disabled={!batchIds.size}
                value=""
                onChange={(e) => {
                  if (e.target.value !== '') applyBatch({ rating: Number(e.target.value) }, `Rated ${e.target.value}★`);
                }}
              >
                <option value="">Rate…</option>
                {[5, 4, 3, 2, 1, 0].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? 'Clear rating' : `${n} star${n === 1 ? '' : 's'}`}
                  </option>
                ))}
              </select>
              <button disabled={!batchIds.size} onClick={() => setBatchIds(new Set())}>
                Clear
              </button>
            </div>
          )}

          <details className="xp-view-options">
            <summary>
              View options · {visible.length} of {counts.total} photos
            </summary>
            <div className="xp-view-controls">
              <label className="xp-search">
                <span className="sr-only">Search photos</span>
                <input
                  type="search"
                  placeholder="Search filename, caption, or note"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <label>
                Thumbnail size
                <input
                  type="range"
                  min="160"
                  max="360"
                  step="40"
                  value={thumbSize}
                  onChange={(e) => setThumbSize(Number(e.target.value))}
                />
              </label>
              <label>
                Display
                <select aria-label="Photo display" value={fit} onChange={(e) => setFit(e.target.value as typeof fit)}>
                  <option value="contain">Fit</option>
                  <option value="cover">Fill</option>
                </select>
              </label>
              <label>
                Min rating
                <select
                  aria-label="Minimum star rating"
                  value={minRating}
                  onChange={(e) => setMinRating(Number(e.target.value))}
                >
                  <option value={0}>Any</option>
                  <option value={1}>1★+</option>
                  <option value={2}>2★+</option>
                  <option value={3}>3★+</option>
                  <option value={4}>4★+</option>
                  <option value={5}>5★ only</option>
                </select>
              </label>
              <label>
                Sort
                <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
                  <option value="original">Import order</option>
                  <option value="rating">Rating</option>
                  <option value="name">Name</option>
                  <option value="status">Status</option>
                </select>
              </label>
              <button
                onClick={() => {
                  const ids = new Set(visible.map((p) => p.id));
                  setPhotos((prev) =>
                    prev.map((p) =>
                      ids.has(p.id) ? { ...p, picked: !visible.every((v) => v.picked), rejected: false } : p
                    )
                  );
                }}
                disabled={!visible.length}
              >
                {visible.length && visible.every((p) => p.picked) ? 'Deselect visible' : 'Select visible'}
              </button>
            </div>
          </details>

          {visible.length ? (
            <>
              {(filter === 'duplicates' || filter === 'blurry') && (
                <p className="xp-suggest-banner" role="status">
                  {filter === 'duplicates'
                    ? 'Suggest only — groups near-duplicate visual hashes and EXIF bursts (≤ 3s apart). Nothing is auto-deleted or rejected.'
                    : 'Suggest only — flags lower Laplacian edge sharpness frames for manual review. Shallow depth of field or soft light can also score lower.'}
                </p>
              )}
              <div ref={gridContainerRef} className={useVirtual ? 'xp-virtual-host' : undefined}>
                {useVirtual ? (
                  <div
                    className="xp-virtual-spacer"
                    style={{ height: `${vTotalRows * vRowH}px` }}
                    data-virtual-total={visible.length}
                    data-virtual-rendered={vItems.length}
                  >
                    <div
                      className="xp-grid xp-grid-virtual"
                      style={{
                        transform: `translateY(${vStartRow * vRowH}px)`,
                        gridTemplateColumns: `repeat(${vCols}, minmax(0, 1fr))`,
                        gap: `${gridGap}px`,
                      }}
                    >
                      {vItems.map((p) => {
                        const isMarked = batchIds.has(p.id);
                        const badge = statusBadge(p);
                        const isBroken = brokenIds.has(p.id);
                        const dupGroup = analysis.groupByPhotoId.get(p.id);
                        const blurFlag = analysis.blurFlags.get(p.id);
                        const displaySrc = p.thumbSrc || p.src;
                        return (
                          <article
                            className={`xp-photo xp-photo-virtual ${p.picked ? 'is-selected' : ''} ${p.rejected ? 'is-rejected' : ''} ${isMarked ? 'is-batch-marked' : ''}`}
                            key={p.id}
                            style={{ height: `${vRowH - gridGap}px` }}
                          >
                            {batchMode && (
                              <label className="xp-batch-check">
                                <input
                                  type="checkbox"
                                  checked={isMarked}
                                  onChange={() => toggleBatchId(p.id)}
                                  aria-label={`Mark ${p.name} for batch action`}
                                />
                              </label>
                            )}
                            <button
                              className="xp-photo-open"
                              onClick={() => {
                                if (batchMode) {
                                  toggleBatchId(p.id);
                                  return;
                                }
                                setReviewSelected(false);
                                setCompareMode(false);
                                setActiveId(p.id);
                                setZoom(1);
                                setMode('review');
                              }}
                              aria-label={`Review ${p.name}`}
                            >
                              {isBroken || !displaySrc ? (
                                <div className="xp-broken">
                                  <span>Image unavailable</span>
                                  <small>Original missing locally</small>
                                </div>
                              ) : (
                                <img
                                  src={displaySrc}
                                  width={p.width ?? 400}
                                  height={p.height ?? 300}
                                  alt={p.caption || p.name}
                                  loading="lazy"
                                  decoding="async"
                                  style={{ objectFit: fit }}
                                  onError={() => markBroken(p.id)}
                                />
                              )}
                              {(dupGroup || blurFlag) && (
                                <span className="xp-flag-row">
                                  {dupGroup && (
                                    <em className="xp-flag-pill" title={dupGroup.reason}>
                                      {dupGroup.kind === 'burst' ? 'Burst' : 'Similar'}
                                    </em>
                                  )}
                                  {blurFlag && (
                                    <em className="xp-flag-pill xp-flag-blur" title={blurFlag.reason}>
                                      Soft?
                                    </em>
                                  )}
                                </span>
                              )}
                            </button>
                            <div className="xp-photo-caption">
                              <span>
                                {p.name}
                                {badge && <small>{badge}</small>}
                              </span>
                              <button
                                className="xp-favorite"
                                aria-label={`Favorite ${p.name}`}
                                aria-pressed={p.picked}
                                onClick={() => togglePick(p)}
                              >
                                {p.picked ? '♥ Picked' : '♡ Pick'}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="xp-grid" style={{ '--thumb-size': `${thumbSize}px` } as React.CSSProperties}>
                    {visible.map((p, i) => {
                      const isMarked = batchIds.has(p.id);
                      const badge = statusBadge(p);
                      const isBroken = brokenIds.has(p.id);
                      const dupGroup = analysis.groupByPhotoId.get(p.id);
                      const blurFlag = analysis.blurFlags.get(p.id);
                      const displaySrc = p.thumbSrc || p.src;
                      return (
                        <article
                          className={`xp-photo ${p.picked ? 'is-selected' : ''} ${p.rejected ? 'is-rejected' : ''} ${isMarked ? 'is-batch-marked' : ''}`}
                          key={p.id}
                        >
                          {batchMode && (
                            <label className="xp-batch-check">
                              <input
                                type="checkbox"
                                checked={isMarked}
                                onChange={() => toggleBatchId(p.id)}
                                aria-label={`Mark ${p.name} for batch action`}
                              />
                            </label>
                          )}
                          <button
                            className="xp-photo-open"
                            onClick={() => {
                              if (batchMode) {
                                toggleBatchId(p.id);
                                return;
                              }
                              setReviewSelected(false);
                              setCompareMode(false);
                              setActiveId(p.id);
                              setZoom(1);
                              setMode('review');
                            }}
                            aria-label={`Review ${p.name}`}
                          >
                            {isBroken || !displaySrc ? (
                              <div className="xp-broken">
                                <span>Image unavailable</span>
                                <small>Original missing locally</small>
                              </div>
                            ) : (
                              <Image
                                src={displaySrc}
                                width={p.width ?? 1400}
                                height={p.height ?? 933}
                                alt={p.caption || p.name}
                                sizes="(max-width: 1199px) 50vw, 33vw"
                                priority={i < 2}
                                style={{ objectFit: fit }}
                                unoptimized={displaySrc.startsWith('blob:')}
                                onError={() => markBroken(p.id)}
                              />
                            )}
                            {(dupGroup || blurFlag) && (
                              <span className="xp-flag-row">
                                {dupGroup && (
                                  <em className="xp-flag-pill" title={dupGroup.reason}>
                                    {dupGroup.kind === 'burst' ? 'Burst' : 'Similar'}
                                  </em>
                                )}
                                {blurFlag && (
                                  <em className="xp-flag-pill xp-flag-blur" title={blurFlag.reason}>
                                    Soft?
                                  </em>
                                )}
                              </span>
                            )}
                          </button>
                          <div className="xp-photo-caption">
                            <span>
                              {p.name}
                              {badge && <small>{badge}</small>}
                            </span>
                            <button
                              className="xp-favorite"
                              aria-label={`Favorite ${p.name}`}
                              aria-pressed={p.picked}
                              onClick={() => togglePick(p)}
                            >
                              {p.picked ? '♥ Picked' : '♡ Pick'}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="product-empty">
              <h2>No matching photos</h2>
              <p>Adjust your filters or import photographs to begin.</p>
              <button
                onClick={() => {
                  setFilter('all');
                  setMinRating(0);
                  setSearch('');
                }}
              >
                Show all photos
              </button>
            </div>
          )}
        </>
      )}

      {/* ── 2. PROOFING (Photographer Prep + Preview as Client) ── */}
      {mode === 'proofing' && (
        <section className="xp-proofing-stage">
          <div className="xp-delivery-title">
            <div>
              <h2>{clientPreview ? 'Client review preview' : 'Proofing collection'}</h2>
              <p>
                {clientPreview
                  ? 'Simulated client view — approvals and revision notes stay strictly in this browser.'
                  : `${counts.proofing} in proofing · ${counts.approved} approved · ${counts.revisions} revisions · ${counts.pending} pending`}
              </p>
            </div>
            <div className="xp-toolbar-right">
              {clientPreview ? (
                <button className="xp-primary" onClick={() => setClientPreview(false)}>
                  Return to photographer view
                </button>
              ) : (
                <>
                  <button
                    className="xp-primary"
                    disabled={!proofingPhotos.length}
                    onClick={() => {
                      setClientIndex(0);
                      setClientPreview(true);
                    }}
                  >
                    Preview as Client
                  </button>
                  <button onClick={() => setMode('delivery')}>Go to Delivery</button>
                </>
              )}
            </div>
          </div>

          <p className="xp-local-banner">
            Browser-local proofing simulation — no shareable link is created, no customer account is used, and no email
            is sent.
          </p>

          {!proofingPhotos.length ? (
            <div className="product-empty">
              <h3>No photographs in proofing yet</h3>
              <p>Favorite images in Library or Review, or add them with batch actions to prepare a proofing set.</p>
              <button onClick={() => setMode('library')}>Back to Library</button>
            </div>
          ) : clientPreview && activeClientPhoto ? (
            <div className="xp-client-view">
              <div className="xp-client-stage">
                <img
                  src={activeClientPhoto.src || activeClientPhoto.thumbSrc || ''}
                  alt={activeClientPhoto.caption || activeClientPhoto.name}
                  style={{ objectFit: 'contain' }}
                />
                <button
                  className="xp-prev"
                  aria-label="Previous proofing photo"
                  onClick={() => setClientIndex((i) => (i - 1 + proofingPhotos.length) % proofingPhotos.length)}
                >
                  ←
                </button>
                <button
                  className="xp-next"
                  aria-label="Next proofing photo"
                  onClick={() => setClientIndex((i) => (i + 1) % proofingPhotos.length)}
                >
                  →
                </button>
              </div>
              <div className="xp-client-panel">
                <span className="xp-client-pos">
                  {clientIndex + 1} of {proofingPhotos.length} · {activeClientPhoto.name}
                </span>
                <h3>{activeClientPhoto.caption || activeClientPhoto.name}</h3>
                <p className="xp-client-status">
                  Decision:{' '}
                  <strong>
                    {activeClientPhoto.review === 'approved'
                      ? 'Approved'
                      : activeClientPhoto.review === 'revisions'
                        ? 'Revision requested'
                        : 'Pending'}
                  </strong>
                </p>
                <div className="xp-proof-actions">
                  <button
                    className="xp-primary"
                    aria-pressed={activeClientPhoto.review === 'approved'}
                    onClick={() => mutate(activeClientPhoto.id, { review: 'approved' }, `Approved ${activeClientPhoto.name}`)}
                  >
                    Approve
                  </button>
                  <button
                    aria-pressed={activeClientPhoto.review === 'revisions'}
                    onClick={() =>
                      mutate(activeClientPhoto.id, { review: 'revisions' }, `Requested revision on ${activeClientPhoto.name}`)
                    }
                  >
                    Request revision
                  </button>
                  <button onClick={() => mutate(activeClientPhoto.id, { review: 'pending' }, 'Cleared decision')}>
                    Clear
                  </button>
                </div>
                <label>
                  Revision note (optional)
                  <textarea
                    rows={3}
                    maxLength={1000}
                    placeholder="Share a note about cropping, exposure, or retouching…"
                    value={activeClientPhoto.comment}
                    onChange={(e) => mutate(activeClientPhoto.id, { comment: e.target.value.slice(0, 1000) })}
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="xp-proof-list">
              {proofingPhotos.map((p) => (
                <article className="xp-proof-row" key={p.id}>
                  <img src={p.thumbSrc || p.src} width={p.width} height={p.height} alt={p.caption} />
                  <div>
                    <div className="xp-proof-head">
                      <strong>{p.name}</strong>
                      <span className={`xp-decision-pill xp-dec-${p.review}`}>
                        {p.review === 'approved'
                          ? '✓ Approved'
                          : p.review === 'revisions'
                            ? '↻ Revision requested'
                            : 'Pending'}
                      </span>
                      {p.rating > 0 && <small className="xp-proof-rating">{'★'.repeat(p.rating)}</small>}
                    </div>
                    <div className="xp-proof-actions">
                      <button
                        aria-pressed={p.review === 'approved'}
                        onClick={() => mutate(p.id, { review: 'approved' })}
                      >
                        Approve
                      </button>
                      <button
                        aria-pressed={p.review === 'revisions'}
                        onClick={() => mutate(p.id, { review: 'revisions' })}
                      >
                        Request changes
                      </button>
                      <button onClick={() => mutate(p.id, { review: 'pending' })}>Clear decision</button>
                      <button onClick={() => toggleProofing(p)}>Remove from proofing</button>
                    </div>
                    <label>
                      Feedback for {p.name}
                      <textarea
                        rows={2}
                        value={p.comment}
                        onChange={(e) => mutate(p.id, { comment: e.target.value.slice(0, 1000) })}
                      />
                    </label>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── 3. DELIVERY / EXPORT ── */}
      {mode === 'delivery' && (
        <section className="xp-delivery">
          <div className="xp-delivery-title">
            <div>
              <h2>Your final selection</h2>
              <p>
                {counts.exportCount} file{counts.exportCount === 1 ? '' : 's'} ready to export
                {counts.exportBytes > 0 ? ` · ${formatBytes(counts.exportBytes)} original uploads` : ' · original image files'}
              </p>
            </div>
            <div className="xp-toolbar-right">
              <button onClick={exportCsv} disabled={!photos.length}>
                Download CSV manifest
              </button>
              <button
                className="xp-primary"
                onClick={() => void exportPicks()}
                disabled={!counts.exportCount || working}
              >
                {working ? 'Preparing download…' : 'Download Selected Photos'}
              </button>
            </div>
          </div>

          <div className="xp-export-options">
            <label className="xp-check">
              <input
                type="checkbox"
                checked={excludeRejected}
                onChange={(e) => setExcludeRejected(e.target.checked)}
              />
              Exclude rejected photographs from ZIP and manifest export column
            </label>
            <span className="xp-export-meta">
              {counts.picks} picked · {counts.approved} approved · {counts.revisions} revisions · {counts.rejected} rejected
            </span>
          </div>

          {counts.picks ? (
            <>
              <div className="xp-grid">
                {photos
                  .filter((p) => p.picked)
                  .map((p) => (
                    <article className="xp-photo" key={p.id}>
                      <img src={p.thumbSrc || p.src} width={p.width} height={p.height} alt={p.caption} loading="lazy" />
                      <div className="xp-photo-caption">
                        <span>
                          {p.name}
                          {statusBadge(p) && <small>{statusBadge(p)}</small>}
                        </span>
                        <button onClick={() => mutate(p.id, { picked: false })} aria-label={`Remove ${p.name} from delivery`}>
                          Remove
                        </button>
                      </div>
                    </article>
                  ))}
              </div>

              <details
                className="xp-proof"
                open={proofingOpen}
                onToggle={(e) => setProofingOpen(e.currentTarget.open)}
              >
                <summary>Client review preview</summary>
                <p>
                  Approvals and feedback stay in this browser. No link is shared and no client is notified.{' '}
                  <button
                    type="button"
                    className="xp-inline-btn"
                    onClick={() => {
                      setClientIndex(0);
                      setClientPreview(true);
                      setMode('proofing');
                    }}
                  >
                    Open full client preview →
                  </button>
                </p>
                {photos
                  .filter((p) => p.picked)
                  .map((p) => (
                    <article className="xp-proof-row" key={p.id}>
                      <img src={p.thumbSrc || p.src} width={p.width} height={p.height} alt={p.caption} />
                      <div>
                        <strong>{p.name}</strong>
                        <div className="xp-proof-actions">
                          <button
                            aria-pressed={p.review === 'approved'}
                            onClick={() => mutate(p.id, { review: 'approved' })}
                          >
                            Approve
                          </button>
                          <button
                            aria-pressed={p.review === 'revisions'}
                            onClick={() => mutate(p.id, { review: 'revisions' })}
                          >
                            Request changes
                          </button>
                          <button onClick={() => mutate(p.id, { review: 'pending' })}>Clear decision</button>
                        </div>
                        <label>
                          Feedback for {p.name}
                          <textarea
                            rows={2}
                            value={p.comment}
                            onChange={(e) => mutate(p.id, { comment: e.target.value.slice(0, 1000) })}
                          />
                        </label>
                      </div>
                    </article>
                  ))}
              </details>
            </>
          ) : (
            <div className="product-empty">
              <h3>No favorites yet</h3>
              <p>Choose the heart on a photograph to add it to your delivery.</p>
              <button onClick={() => setMode('library')}>Back to Library</button>
            </div>
          )}
        </section>
      )}

      {/* ── 4. REVIEW (Full-size viewer + Compare + Shortcuts) ── */}
      {mode === 'review' && !active && (
        <div className="product-empty">
          <h2>No selected photos</h2>
          <button onClick={() => setMode('library')}>Back to Library</button>
        </div>
      )}

      {mode === 'review' && active && typeof document !== 'undefined' && createPortal(
        <div className="xp-app xp-review-portal">
        <section ref={reviewRef} className="xp-review" role="dialog" aria-modal="true" aria-label="Full image review">
          <div className="xp-review-top">
            <button
              onClick={() => {
                setMode('library');
                setZoom(1);
                setCompareMode(false);
              }}
            >
              ← Close review
            </button>
            <span>
              {active.name} · {Math.max(0, focusPhotos.findIndex((p) => p.id === active.id)) + 1} of{' '}
              {focusPhotos.length}
              {active.rejected ? ' · Rejected' : ''}
            </span>
            <div className="xp-review-top-actions">
              <button
                aria-pressed={compareMode}
                disabled={focusPhotos.length < 2}
                onClick={() => {
                  if (compareMode) setCompareMode(false);
                  else openCompareMode();
                }}
              >
                Compare
              </button>
              <button
                aria-pressed={autoAdvance}
                onClick={() => setAutoAdvance((v) => !v)}
                title="Auto-advance after rating, pick, or reject (A)"
              >
                Auto-advance
              </button>
              <button disabled={!undoStack.length} onClick={undoAction} title="Undo (Z)">
                Undo
              </button>
              <button aria-pressed={shortcutsOpen} onClick={() => setShortcutsOpen((v) => !v)} aria-label="Keyboard shortcuts">
                ?
              </button>
              <button aria-pressed={info} onClick={() => setInfo(!info)}>
                Info
              </button>
            </div>
          </div>

          <div
            className={`xp-review-image ${compareMode && comparePhotos.length >= 2 ? 'is-comparing' : ''}`}
            onTouchStart={(e) => {
              touchX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - touchX.current;
              if (!compareMode && Math.abs(dx) > 60) {
                shift(dx < 0 ? 1 : -1);
              }
            }}
          >
            {compareMode && comparePhotos.length >= 2 ? (
              <div className="xp-compare-wrap">
                <div className="xp-compare-sync-bar" role="region" aria-label="Synced compare controls">
                  <div className="xp-compare-counts" role="group" aria-label="Compare pane count">
                    <span>Compare:</span>
                    {([2, 3, 4] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        disabled={focusPhotos.length < n}
                        aria-pressed={compareCount === n}
                        onClick={() => openCompareMode(n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <label className="xp-compare-zoom">
                    Synced zoom ({compareZoom.toFixed(1)}×)
                    <input
                      type="range"
                      min="1"
                      max="4"
                      step="0.25"
                      value={compareZoom}
                      onChange={(e) => {
                        const z = Number(e.target.value);
                        setCompareZoom(z);
                        if (z === 1) setComparePan({ x: 0, y: 0 });
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setCompareZoom(1);
                      setComparePan({ x: 0, y: 0 });
                    }}
                  >
                    Reset view
                  </button>
                </div>
                <div
                  className={`xp-compare-grid xp-compare-${comparePhotos.length}`}
                  onWheel={(e) => {
                    if (!e.ctrlKey && !e.metaKey && compareZoom === 1) return;
                    e.preventDefault();
                    setCompareZoom((z) => Math.max(1, Math.min(4, Number((z + (e.deltaY < 0 ? 0.25 : -0.25)).toFixed(2)))));
                  }}
                >
                  {comparePhotos.map((cp, paneIdx) => (
                    <div className="xp-compare-pane" key={`${paneIdx}-${cp.id}`}>
                      <div
                        className="xp-compare-viewport"
                        style={{ cursor: compareZoom > 1 ? 'grab' : 'default', touchAction: compareZoom > 1 ? 'none' : 'auto' }}
                        onPointerDown={(e) => {
                          if (compareZoom <= 1) return;
                          e.currentTarget.setPointerCapture(e.pointerId);
                          panDragRef.current = { x: e.clientX, y: e.clientY, ox: comparePan.x, oy: comparePan.y };
                        }}
                        onPointerMove={(e) => {
                          const pd = panDragRef.current;
                          if (!pd) return;
                          setComparePan({
                            x: pd.ox + (e.clientX - pd.x),
                            y: pd.oy + (e.clientY - pd.y),
                          });
                        }}
                        onPointerUp={() => {
                          panDragRef.current = null;
                        }}
                        onPointerCancel={() => {
                          panDragRef.current = null;
                        }}
                      >
                        <img
                          src={cp.src || cp.thumbSrc || ''}
                          alt={cp.caption || cp.name}
                          draggable={false}
                          style={{
                            transform: `translate(${comparePan.x}px, ${comparePan.y}px) scale(${compareZoom})`,
                            transformOrigin: 'center center',
                          }}
                        />
                      </div>
                      <div className="xp-compare-bar">
                        <select
                          aria-label={`Choose comparison photo ${paneIdx + 1}`}
                          value={cp.id}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            setCompareIds((prev) => {
                              const copy = [...comparePhotos.map((x) => x.id)];
                              copy[paneIdx] = nextId;
                              return copy;
                            });
                            if (paneIdx === 0) setActiveId(nextId);
                          }}
                        >
                          {focusPhotos.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        <button aria-pressed={cp.picked} onClick={() => togglePick(cp)}>
                          {cp.picked ? '♥ Picked' : '♡ Pick'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="xp-zoom-surface">
                <img
                  src={active.src || active.thumbSrc || ''}
                  alt={active.caption || active.name}
                  style={{ transform: `scale(${zoom})` }}
                  onError={() => markBroken(active.id)}
                />
              </div>
            )}
            {!compareMode && (
              <>
                <button className="xp-prev" aria-label="Previous photo" onClick={() => shift(-1)}>
                  ←
                </button>
                <button className="xp-next" aria-label="Next photo" onClick={() => shift(1)}>
                  →
                </button>
              </>
            )}
          </div>

          <div className="xp-review-controls">
            <button aria-pressed={active.picked} onClick={() => togglePick(active)}>
              {active.picked ? '♥ Favorited' : '♡ Favorite'}
            </button>
            <button aria-pressed={Boolean(active.rejected)} className="xp-reject-btn" onClick={() => toggleReject(active)}>
              {active.rejected ? '✕ Rejected' : '✕ Reject'}
            </button>
            <div className="xp-stars" role="group" aria-label="Photo rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  aria-label={`Rate ${n} stars`}
                  aria-pressed={active.rating === n}
                  onClick={() => setRating(active, active.rating === n ? 0 : n)}
                >
                  {n <= active.rating ? '★' : '☆'}
                </button>
              ))}
              {active.rating > 0 && (
                <button className="xp-clear-star" aria-label="Clear rating" onClick={() => setRating(active, 0)}>
                  0
                </button>
              )}
            </div>
            <button onClick={() => setZoom(1)} aria-pressed={zoom === 1}>
              Fit
            </button>
            <button onClick={() => setZoom((z) => (z === 1 ? 2 : 1))} aria-pressed={zoom > 1}>
              Zoom {zoom}×
            </button>
            <button className="xp-primary" onClick={() => setMode('delivery')}>
              Delivery ({counts.picks})
            </button>
          </div>

          <details className="xp-film">
            <summary>Filmstrip</summary>
            <div ref={filmstripRef}>
              {focusPhotos.map((p) => (
                <button
                  aria-label={`View ${p.name}`}
                  aria-current={p.id === active.id ? 'true' : undefined}
                  className={p.rejected ? 'is-rejected' : p.picked ? 'is-selected' : ''}
                  key={p.id}
                  onClick={() => {
                    setActiveId(p.id);
                    setZoom(1);
                  }}
                >
                  <img src={p.thumbSrc || p.src} width={p.width} height={p.height} alt="" />
                  {(p.picked || p.rejected || p.rating > 0) && (
                    <span className="xp-film-badge" aria-hidden="true">
                      {p.rejected ? '✕' : p.picked ? '♥' : `★${p.rating}`}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </details>

          {shortcutsOpen && (
            <div className="xp-info xp-shortcuts" role="region" aria-label="Keyboard shortcuts">
              <strong>Keyboard shortcuts</strong>
              <dl>
                <div><dt>← / → / J / K</dt><dd>Previous / next photo</dd></div>
                <div><dt>Space</dt><dd>Advance to next photo</dd></div>
                <div><dt>1 – 5</dt><dd>Assign star rating</dd></div>
                <div><dt>0</dt><dd>Clear star rating</dd></div>
                <div><dt>P / F</dt><dd>Pick or unpick favorite</dd></div>
                <div><dt>X</dt><dd>Reject or restore</dd></div>
                <div><dt>A</dt><dd>Toggle auto-advance</dd></div>
                <div><dt>Z / U / Ctrl+Z</dt><dd>Undo last action</dd></div>
                <div><dt>C</dt><dd>Toggle 2–4 synced compare</dd></div>
                <div><dt>?</dt><dd>Show / hide shortcuts</dd></div>
                <div><dt>Esc</dt><dd>Close panel or reviewer</dd></div>
              </dl>
              <button onClick={() => setShortcutsOpen(false)}>Close</button>
            </div>
          )}

          {info && (
            <div className="xp-info">
              <label>
                Caption
                <textarea
                  value={active.caption}
                  onChange={(e) => mutate(active.id, { caption: e.target.value.slice(0, 240) })}
                />
              </label>
              <dl className="xp-meta-list">
                {active.width && active.height && (
                  <div><dt>Dimensions</dt><dd>{active.width} × {active.height}</dd></div>
                )}
                {active.size && (
                  <div><dt>File size</dt><dd>{formatBytes(active.size)}</dd></div>
                )}
                {active.exif?.captureTime && (
                  <div><dt>Captured</dt><dd>{active.exif.captureTime}</dd></div>
                )}
                {active.exif?.camera && (
                  <div><dt>Camera</dt><dd>{active.exif.camera}</dd></div>
                )}
                {active.exif?.lens && (
                  <div><dt>Lens</dt><dd>{active.exif.lens}</dd></div>
                )}
                {active.exif?.shutter && (
                  <div><dt>Shutter</dt><dd>{active.exif.shutter}</dd></div>
                )}
                {active.exif?.aperture && (
                  <div><dt>Aperture</dt><dd>{active.exif.aperture}</dd></div>
                )}
                {active.exif?.iso && (
                  <div><dt>ISO</dt><dd>{active.exif.iso}</dd></div>
                )}
                {typeof active.sharpness === 'number' && (
                  <div><dt>Sharpness</dt><dd>{Math.round(active.sharpness)}</dd></div>
                )}
                <div><dt>Proofing</dt><dd>{isInProofing(active) ? 'Included' : 'Not included'}</dd></div>
                <div><dt>Client decision</dt><dd>{active.review === 'approved' ? 'Approved' : active.review === 'revisions' ? 'Revision requested' : 'Pending'}</dd></div>
              </dl>
              {analysis.groupByPhotoId.get(active.id) && (
                <p className="xp-info-flag">
                  <strong>Group note:</strong> {analysis.groupByPhotoId.get(active.id)!.reason}
                </p>
              )}
              {analysis.blurFlags.get(active.id) && (
                <p className="xp-info-flag">
                  <strong>Sharpness note:</strong> {analysis.blurFlags.get(active.id)!.reason}
                </p>
              )}
              <button onClick={() => toggleProofing(active)}>
                {isInProofing(active) ? 'Remove from proofing' : 'Add to proofing'}
              </button>
              <p>{active.credit ?? 'Your original upload · stored on this device'}</p>
              {active.source === 'upload' && (
                <button className="xp-reject-btn" disabled={working} onClick={() => void removeImported()}>
                  Remove original from this browser
                </button>
              )}
            </div>
          )}
        </section>
        </div>,
        document.body
      )}
    </div>
  );
}
