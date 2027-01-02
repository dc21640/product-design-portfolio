'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent,
} from 'react';
import {
  clearAllRollBlobs,
  deleteRollBlob,
  getRollBlob,
  loadRollState,
  makeUniqueFilename,
  putRollBlob,
  readImageMetaAndThumb,
  renderRecapPng,
  saveRollState,
  validateRollFile,
  type RollRecapFormat,
} from '@/lib/roll-storage';
import {
  createSeedState,
  DEMO_CONTRIBUTORS,
  emptyReactions,
  getContributor,
  REACTION_KEYS,
  REACTION_META,
  ROLL_COVER_PRESETS,
  type RollActivityItem,
  type RollAlbum,
  type RollContributor,
  type RollPhoto,
  type RollReactionKey,
  type RollRecapLayout,
  type RollState,
} from '@/lib/roll-types';

type Tab = 'home' | 'albums' | 'activity' | 'you';
type SubView = 'none' | 'album' | 'recap';
type SortMode = 'newest' | 'oldest' | 'favorites';

function uid(prefix: string) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function formatDate(dateStr?: string) {
  if (!dateStr) return 'No date set';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function relativeTime(ts: number) {
  const diff = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 14) return `${days}d ago`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function Avatar({
  contributor,
  size = 'md',
}: {
  contributor: RollContributor;
  size?: 'sm' | 'md';
}) {
  return (
    <span
      className={`roll-avatar ${size === 'sm' ? 'roll-avatar--sm' : ''}`}
      style={{ background: contributor.color, color: contributor.textColor }}
      title={contributor.name}
      aria-hidden="true"
    >
      {contributor.initial}
    </span>
  );
}

function AvatarStack({ memberIds }: { memberIds: RollContributor['id'][] }) {
  const unique = Array.from(new Set(memberIds)).slice(0, 4);
  return (
    <span className="roll-avatar-stack" aria-hidden="true">
      {unique.map((id) => (
        <Avatar key={id} contributor={getContributor(id)} size="sm" />
      ))}
    </span>
  );
}

export function RollApp() {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<RollState>(() => createSeedState());
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  const [missingBlobs, setMissingBlobs] = useState<Record<string, boolean>>({});
  const blobUrlsRef = useRef<Record<string, string>>({});

  // Navigation
  const [tab, setTab] = useState<Tab>('home');
  const [subView, setSubView] = useState<SubView>('none');
  const [activeAlbumId, setActiveAlbumId] = useState<string | null>(null);

  // Filters & controls
  const [albumQuery, setAlbumQuery] = useState('');
  const [contributorFilter, setContributorFilter] = useState<'all' | RollContributor['id']>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [dragOver, setDragOver] = useState(false);

  // Sequential Reveal ceremony + countdown
  const [developing, setDeveloping] = useState<{ albumId: string; revealedCount: number; total: number } | null>(null);
  const developTimerRef = useRef<number | null>(null);
  const [revealCountdownSec, setRevealCountdownSec] = useState(6 * 3600 + 42 * 60 + 18);

  // Optional 4-step guided path (auto-checks off as you try each step)
  const [showGuide, setShowGuide] = useState(true);
  const [guideDone, setGuideDone] = useState({
    added: false,
    switched: false,
    revealed: false,
    recapped: false,
  });

  // Upload queue progress + detailed skipped errors
  const [uploading, setUploading] = useState(false);
  const [importProgress, setImportProgress] = useState<{ current: number; total: number; fileName: string } | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modals / overlays
  const [albumModal, setAlbumModal] = useState<'create' | 'edit' | null>(null);
  const [albumTitle, setAlbumTitle] = useState('');
  const [albumDesc, setAlbumDesc] = useState('');
  const [albumDate, setAlbumDate] = useState('2026-11-15');
  const [albumCover, setAlbumCover] = useState(ROLL_COVER_PRESETS[0].src);
  const [albumReveal, setAlbumReveal] = useState(false);
  const [confirmDeleteAlbum, setConfirmDeleteAlbum] = useState(false);

  // Viewer
  const [viewerPhotoId, setViewerPhotoId] = useState<string | null>(null);
  const swipeStartRef = useRef<number | null>(null);

  // Recap composer state
  const [recapTitle, setRecapTitle] = useState('');
  const [recapSubtitle, setRecapSubtitle] = useState('');
  const [recapLayout, setRecapLayout] = useState<RollRecapLayout>('editorial');
  const [recapFormat, setRecapFormat] = useState<RollRecapFormat>('story');
  const [recapPhotoIds, setRecapPhotoIds] = useState<string[]>([]);
  const [exportingRecap, setExportingRecap] = useState(false);

  // Status / errors
  const [status, setStatus] = useState<{ text: string; isError?: boolean } | null>(null);

  const announce = useCallback((text: string, isError = false) => {
    setStatus({ text, isError });
  }, []);

  // Load persisted state once on mount
  useEffect(() => {
    const { state: loaded, recovered } = loadRollState();
    setState(loaded);
    setHydrated(true);
    if (recovered) {
      announce(
        'Saved ROLL data looked invalid and was restored to the sample demo albums.',
        true,
      );
    }
  }, [announce]);

  // Persist state changes
  useEffect(() => {
    if (!hydrated) return;
    const res = saveRollState(state);
    if (!res.ok && res.error) {
      announce(res.error, true);
    }
  }, [state, hydrated, announce]);

  // Hydrate IndexedDB blobs for uploaded photos
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    const uploaded = state.photos.filter((p) => p.source === 'upload');
    const missingFromMap = uploaded.filter(
      (p) => !blobUrlsRef.current[p.id] && !missingBlobs[p.id],
    );
    if (missingFromMap.length === 0) return;

    (async () => {
      for (const photo of missingFromMap) {
        try {
          const blob = await getRollBlob(photo.id);
          if (cancelled) return;
          if (!blob) {
            setMissingBlobs((prev) => ({ ...prev, [photo.id]: true }));
            continue;
          }
          const url = URL.createObjectURL(blob);
          blobUrlsRef.current[photo.id] = url;
          setBlobUrls((prev) => ({ ...prev, [photo.id]: url }));
        } catch {
          if (!cancelled) {
            setMissingBlobs((prev) => ({ ...prev, [photo.id]: true }));
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrated, state.photos, missingBlobs]);

  // Clean up object URLs & developing timer on unmount
  useEffect(() => {
    const urls = blobUrlsRef.current;
    return () => {
      Object.values(urls).forEach((u) => URL.revokeObjectURL(u));
      if (developTimerRef.current) window.clearInterval(developTimerRef.current);
    };
  }, []);

  // Gentle live countdown tick for locked Reveal albums
  useEffect(() => {
    const id = window.setInterval(() => {
      setRevealCountdownSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const formatCountdown = (totalSec: number) => {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const pushActivity = useCallback(
    (
      prev: RollState,
      entry: Omit<RollActivityItem, 'id' | 'createdAt'>,
    ): RollActivityItem[] => {
      const next: RollActivityItem = {
        ...entry,
        id: uid('act'),
        createdAt: Date.now(),
      };
      return [next, ...prev.activity].slice(0, 60);
    },
    [],
  );

  const activeContributor = useMemo(
    () => getContributor(state.activeContributorId),
    [state.activeContributorId],
  );

  const activeAlbum = useMemo(
    () => state.albums.find((a) => a.id === activeAlbumId) ?? null,
    [state.albums, activeAlbumId],
  );

  const albumPhotosMap = useMemo(() => {
    const map = new Map<string, RollPhoto[]>();
    for (const p of state.photos) {
      const arr = map.get(p.albumId) ?? [];
      arr.push(p);
      map.set(p.albumId, arr);
    }
    return map;
  }, [state.photos]);

  const getPhotoSrc = useCallback(
    (photo: RollPhoto): string | null => {
      if (photo.source === 'sample') return photo.src ?? null;
      return blobUrls[photo.id] ?? photo.thumb ?? null;
    },
    [blobUrls],
  );

  const getAlbumCoverSrc = useCallback(
    (album: RollAlbum): string => {
      if (album.coverPhotoId) {
        const p = state.photos.find((item) => item.id === album.coverPhotoId);
        if (p) {
          const resolved = getPhotoSrc(p);
          if (resolved) return resolved;
        }
      }
      return album.coverSrc || ROLL_COVER_PRESETS[0].src;
    },
    [state.photos, getPhotoSrc],
  );

  const currentAlbumPhotos = useMemo(() => {
    if (!activeAlbum) return [];
    const list = [...(albumPhotosMap.get(activeAlbum.id) ?? [])];
    const filtered =
      contributorFilter === 'all'
        ? list
        : list.filter((p) => p.contributorId === contributorFilter);
    filtered.sort((a, b) => {
      if (sortMode === 'oldest') return a.createdAt - b.createdAt;
      if (sortMode === 'favorites') {
        const diff = b.favoritedBy.length - a.favoritedBy.length;
        return diff !== 0 ? diff : b.createdAt - a.createdAt;
      }
      return b.createdAt - a.createdAt;
    });
    return filtered;
  }, [activeAlbum, albumPhotosMap, contributorFilter, sortMode]);

  const activeViewerIndex = useMemo(
    () => currentAlbumPhotos.findIndex((p) => p.id === viewerPhotoId),
    [currentAlbumPhotos, viewerPhotoId],
  );
  const viewerPhoto = activeViewerIndex >= 0 ? currentAlbumPhotos[activeViewerIndex] : null;

  const filteredAlbums = useMemo(() => {
    const q = albumQuery.trim().toLowerCase();
    const list = [...state.albums].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return list;
    return list.filter(
      (a) =>
        a.title.toLowerCase().includes(q) || a.description.toLowerCase().includes(q),
    );
  }, [state.albums, albumQuery]);

  // Open helpers
  const openAlbum = useCallback((albumId: string) => {
    setActiveAlbumId(albumId);
    setContributorFilter('all');
    setSortMode('newest');
    setSubView('album');
    setViewerPhotoId(null);
  }, []);

  const openCreateModal = useCallback(() => {
    setAlbumTitle('');
    setAlbumDesc('');
    setAlbumDate('2026-11-15');
    setAlbumCover(ROLL_COVER_PRESETS[0].src);
    setAlbumReveal(false);
    setConfirmDeleteAlbum(false);
    setAlbumModal('create');
  }, []);

  const openEditModal = useCallback((album: RollAlbum) => {
    setAlbumTitle(album.title);
    setAlbumDesc(album.description);
    setAlbumDate(album.eventDate);
    setAlbumCover(album.coverSrc);
    setAlbumReveal(album.revealEnabled);
    setConfirmDeleteAlbum(false);
    setAlbumModal('edit');
  }, []);

  const openRecap = useCallback(
    (album: RollAlbum) => {
      const photos = albumPhotosMap.get(album.id) ?? [];
      const savedIds = (album.recap?.photoIds ?? []).filter((id) =>
        photos.some((p) => p.id === id),
      );
      const favIds = photos
        .filter((p) => p.favoritedBy.length > 0)
        .slice(0, 4)
        .map((p) => p.id);
      setRecapTitle(album.recap?.title ?? album.title);
      setRecapSubtitle(
        album.recap?.subtitle ?? `${formatDate(album.eventDate)} · Shared perspectives.`,
      );
      setRecapLayout(album.recap?.layout ?? 'editorial');
      setRecapPhotoIds(
        savedIds.length > 0 ? savedIds : favIds.length > 0 ? favIds : photos.slice(0, 3).map((p) => p.id),
      );
      setSubView('recap');
    },
    [albumPhotosMap],
  );

  // Switch Demo Friend
  const switchContributor = useCallback(
    (id: RollContributor['id']) => {
      const c = getContributor(id);
      setState((prev) => ({ ...prev, activeContributorId: id }));
      setGuideDone((g) => ({ ...g, switched: true }));
      announce(`Contributing as ${c.name} (simulated demo friend).`);
    },
    [announce],
  );

  // Create or edit album
  const submitAlbumModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = albumTitle.trim();
    if (!cleanTitle) {
      announce('Please enter an album title.', true);
      return;
    }

    if (albumModal === 'create') {
      const now = Date.now();
      const newAlbum: RollAlbum = {
        id: uid('album'),
        title: cleanTitle,
        description: albumDesc.trim(),
        eventDate: albumDate,
        coverSrc: albumCover,
        isSample: false,
        revealEnabled: albumReveal,
        revealLocked: albumReveal,
        createdBy: state.activeContributorId,
        memberIds: [state.activeContributorId],
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        albums: [newAlbum, ...prev.albums],
        activity: pushActivity(prev, {
          type: 'album',
          actorId: prev.activeContributorId,
          albumId: newAlbum.id,
          summary: `Created album "${cleanTitle}"${albumReveal ? ' with delayed Reveal enabled' : ''}.`,
        }),
      }));
      setAlbumModal(null);
      openAlbum(newAlbum.id);
      announce(`Created album "${cleanTitle}". Add photos whenever you are ready.`);
      return;
    }

    if (albumModal === 'edit' && activeAlbum) {
      setState((prev) => ({
        ...prev,
        albums: prev.albums.map((a) =>
          a.id === activeAlbum.id
            ? {
                ...a,
                title: cleanTitle,
                description: albumDesc.trim(),
                eventDate: albumDate,
                coverSrc: albumCover,
                coverPhotoId: albumCover === a.coverSrc ? a.coverPhotoId : undefined,
                revealEnabled: albumReveal,
                revealLocked: albumReveal ? a.revealLocked : false,
                updatedAt: Date.now(),
              }
            : a,
        ),
        activity: pushActivity(prev, {
          type: 'album',
          actorId: prev.activeContributorId,
          albumId: activeAlbum.id,
          summary: `Updated settings for "${cleanTitle}".`,
        }),
      }));
      setAlbumModal(null);
      announce(`Saved changes to "${cleanTitle}".`);
    }
  };

  // Delete album (and associated uploaded blobs)
  const deleteActiveAlbum = async () => {
    if (!activeAlbum) return;
    const doomedPhotos = state.photos.filter((p) => p.albumId === activeAlbum.id);
    for (const p of doomedPhotos) {
      if (p.source === 'upload') {
        try {
          await deleteRollBlob(p.id);
        } catch {
          // Ignore storage cleanup error during deletion
        }
        const url = blobUrlsRef.current[p.id];
        if (url) {
          URL.revokeObjectURL(url);
          delete blobUrlsRef.current[p.id];
        }
      }
    }
    const deletedTitle = activeAlbum.title;
    setState((prev) => ({
      ...prev,
      albums: prev.albums.filter((a) => a.id !== activeAlbum.id),
      photos: prev.photos.filter((p) => p.albumId !== activeAlbum.id),
      activity: pushActivity(prev, {
        type: 'album',
        actorId: prev.activeContributorId,
        albumId: activeAlbum.id,
        summary: `Deleted album "${deletedTitle}".`,
      }),
    }));
    setAlbumModal(null);
    setConfirmDeleteAlbum(false);
    setActiveAlbumId(null);
    setSubView('none');
    setTab('albums');
    announce(`Deleted album "${deletedTitle}" from this browser.`);
  };

  // Import photos with step-by-step progress and explicit full-storage errors
  const handleImportFiles = async (fileList: FileList | File[]) => {
    if (!activeAlbum) return;
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setUploading(true);
    setImportErrors([]);
    const errors: string[] = [];
    const added: RollPhoto[] = [];
    const existingNames = new Set(
      (albumPhotosMap.get(activeAlbum.id) ?? []).map((p) => p.name),
    );
    let renamedCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setImportProgress({ current: i + 1, total: files.length, fileName: file.name });
      const validationError = validateRollFile(file);
      if (validationError) {
        errors.push(validationError);
        continue;
      }
      const uniqueName = makeUniqueFilename(file.name, existingNames);
      if (uniqueName !== file.name) renamedCount += 1;
      existingNames.add(uniqueName);

      try {
        const meta = await readImageMetaAndThumb(file);
        const id = uid('photo');
        await putRollBlob(id, file);
        const objectUrl = URL.createObjectURL(file);
        blobUrlsRef.current[id] = objectUrl;
        setBlobUrls((prev) => ({ ...prev, [id]: objectUrl }));

        added.push({
          id,
          albumId: activeAlbum.id,
          name: uniqueName,
          caption: '',
          source: 'upload',
          thumb: meta.thumb,
          mimeType: file.type,
          size: file.size,
          width: meta.width,
          height: meta.height,
          contributorId: state.activeContributorId,
          createdAt: Date.now() + added.length,
          favoritedBy: [],
          reactions: emptyReactions(),
        });
      } catch (err) {
        const isQuota =
          err instanceof Error &&
          (err.name === 'QuotaExceededError' || /quota|storage.*full/i.test(err.message));
        errors.push(
          isQuota
            ? `Storage is full — could not save "${file.name}". Remove older imports to free space.`
            : err instanceof Error
              ? err.message
              : `Failed to store "${file.name}" in browser storage.`,
        );
      }
    }

    if (added.length > 0) {
      setGuideDone((g) => ({ ...g, added: true }));
      setState((prev) => {
        const actor = getContributor(prev.activeContributorId);
        return {
          ...prev,
          photos: [...added, ...prev.photos],
          albums: prev.albums.map((a) =>
            a.id === activeAlbum.id
              ? {
                  ...a,
                  coverPhotoId: a.coverPhotoId ?? added[0].id,
                  memberIds: Array.from(new Set([...a.memberIds, prev.activeContributorId])),
                  updatedAt: Date.now(),
                }
              : a,
          ),
          activity: pushActivity(prev, {
            type: 'photo',
            actorId: prev.activeContributorId,
            albumId: activeAlbum.id,
            photoId: added[0].id,
            summary: `${actor.name} added ${added.length} ${added.length === 1 ? 'photo' : 'photos'} to "${activeAlbum.title}".`,
          }),
        };
      });
    }

    setUploading(false);
    setImportProgress(null);
    setImportErrors(errors);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (errors.length > 0 && added.length > 0) {
      announce(
        `Added ${added.length} ${added.length === 1 ? 'photo' : 'photos'}${renamedCount ? ` (${renamedCount} renamed)` : ''}. Skipped ${errors.length} file${errors.length === 1 ? '' : 's'}.`,
        true,
      );
    } else if (errors.length > 0) {
      announce(errors[0], true);
    } else if (added.length > 0) {
      announce(
        `Added ${added.length} ${added.length === 1 ? 'photo' : 'photos'} as ${activeContributor.name}${renamedCount ? ` (${renamedCount} renamed)` : ''}.`,
      );
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.length) {
      void handleImportFiles(e.dataTransfer.files);
    }
  };

  // Toggle favorite
  const toggleFavorite = useCallback(
    (photoId: string) => {
      setState((prev) => {
        const photo = prev.photos.find((p) => p.id === photoId);
        if (!photo) return prev;
        const actor = prev.activeContributorId;
        const already = photo.favoritedBy.includes(actor);
        const nextFav = already
          ? photo.favoritedBy.filter((id) => id !== actor)
          : [...photo.favoritedBy, actor];
        return {
          ...prev,
          photos: prev.photos.map((p) =>
            p.id === photoId ? { ...p, favoritedBy: nextFav } : p,
          ),
          activity: already
            ? prev.activity
            : pushActivity(prev, {
                type: 'favorite',
                actorId: actor,
                albumId: photo.albumId,
                photoId,
                summary: `${getContributor(actor).name} favorited ${photo.name}.`,
              }),
        };
      });
    },
    [pushActivity],
  );

  // Toggle reaction
  const toggleReaction = useCallback(
    (photoId: string, key: RollReactionKey) => {
      setState((prev) => {
        const photo = prev.photos.find((p) => p.id === photoId);
        if (!photo) return prev;
        const actor = prev.activeContributorId;
        const current = photo.reactions?.[key] ?? [];
        const has = current.includes(actor);
        const nextList = has ? current.filter((id) => id !== actor) : [...current, actor];
        return {
          ...prev,
          photos: prev.photos.map((p) =>
            p.id === photoId
              ? { ...p, reactions: { ...emptyReactions(), ...p.reactions, [key]: nextList } }
              : p,
          ),
          activity: has
            ? prev.activity
            : pushActivity(prev, {
                type: 'reaction',
                actorId: actor,
                albumId: photo.albumId,
                photoId,
                summary: `${getContributor(actor).name} reacted ${REACTION_META[key].symbol} to ${photo.name}.`,
              }),
        };
      });
    },
    [pushActivity],
  );

  // Delete single photo
  const deleteSinglePhoto = async (photo: RollPhoto) => {
    if (photo.source === 'upload') {
      try {
        await deleteRollBlob(photo.id);
      } catch {
        // Ignore cleanup failure
      }
      const url = blobUrlsRef.current[photo.id];
      if (url) {
        URL.revokeObjectURL(url);
        delete blobUrlsRef.current[photo.id];
      }
    }
    setViewerPhotoId(null);
    setState((prev) => ({
      ...prev,
      photos: prev.photos.filter((p) => p.id !== photo.id),
      albums: prev.albums.map((a) =>
        a.id === photo.albumId
          ? {
              ...a,
              coverPhotoId: a.coverPhotoId === photo.id ? undefined : a.coverPhotoId,
              recap: a.recap
                ? { ...a.recap, photoIds: a.recap.photoIds.filter((id) => id !== photo.id) }
                : undefined,
              updatedAt: Date.now(),
            }
          : a,
      ),
    }));
    announce(`Removed "${photo.name}" from this album.`);
  };

  // Download photo
  const downloadPhoto = async (photo: RollPhoto) => {
    try {
      let href: string | null = null;
      let shouldRevoke = false;
      if (photo.source === 'upload') {
        const blob = await getRollBlob(photo.id);
        if (!blob) {
          announce(`Original file for "${photo.name}" is missing from browser storage.`, true);
          return;
        }
        href = URL.createObjectURL(blob);
        shouldRevoke = true;
      } else {
        href = photo.src ?? null;
      }
      if (!href) return;
      const a = document.createElement('a');
      a.href = href;
      a.download = photo.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (shouldRevoke) setTimeout(() => URL.revokeObjectURL(href!), 1000);
      announce(`Downloaded "${photo.name}".`);
    } catch {
      announce(`Could not download "${photo.name}".`, true);
    }
  };

  // Trigger sequential developing Reveal (respects reduced motion + supports Skip)
  const triggerReveal = (album: RollAlbum) => {
    if (developTimerRef.current) {
      window.clearInterval(developTimerRef.current);
      developTimerRef.current = null;
    }
    const albumCount = (albumPhotosMap.get(album.id) ?? []).length;
    setGuideDone((g) => ({ ...g, revealed: true }));
    setState((prev) => ({
      ...prev,
      albums: prev.albums.map((a) =>
        a.id === album.id
          ? { ...a, revealEnabled: true, revealLocked: false, revealedAt: Date.now(), updatedAt: Date.now() }
          : a,
      ),
      activity: pushActivity(prev, {
        type: 'reveal',
        actorId: prev.activeContributorId,
        albumId: album.id,
        summary: `Triggered Reveal for "${album.title}" (local demo state).`,
      }),
    }));

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || albumCount === 0) {
      setDeveloping(null);
      announce(`Revealed "${album.title}"! Every frame is now visible.`);
      return;
    }

    setDeveloping({ albumId: album.id, revealedCount: 1, total: albumCount });
    announce(`Developing "${album.title}" — frame 1 of ${albumCount}…`);
    let count = 1;
    developTimerRef.current = window.setInterval(() => {
      count += 1;
      if (count >= albumCount) {
        if (developTimerRef.current) {
          window.clearInterval(developTimerRef.current);
          developTimerRef.current = null;
        }
        setDeveloping(null);
        announce(`Revealed "${album.title}"! All ${albumCount} frames developed.`);
      } else {
        setDeveloping({ albumId: album.id, revealedCount: count, total: albumCount });
      }
    }, 520);
  };

  const skipRevealAnimation = () => {
    if (developTimerRef.current) {
      window.clearInterval(developTimerRef.current);
      developTimerRef.current = null;
    }
    setDeveloping(null);
    announce('Reveal animation skipped — all frames are ready.');
  };

  const relockReveal = (album: RollAlbum) => {
    if (developTimerRef.current) {
      window.clearInterval(developTimerRef.current);
      developTimerRef.current = null;
    }
    setDeveloping(null);
    setViewerPhotoId(null);
    setRevealCountdownSec(6 * 3600 + 42 * 60 + 18);
    setState((prev) => ({
      ...prev,
      albums: prev.albums.map((a) =>
        a.id === album.id ? { ...a, revealEnabled: true, revealLocked: true, updatedAt: Date.now() } : a,
      ),
    }));
    announce(`Re-locked "${album.title}" to replay the delayed Reveal demo.`);
  };

  // Viewer keyboard navigation
  useEffect(() => {
    if (!viewerPhoto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewerPhotoId(null);
      } else if (e.key === 'ArrowRight' && currentAlbumPhotos.length > 1) {
        const next = currentAlbumPhotos[(activeViewerIndex + 1) % currentAlbumPhotos.length];
        setViewerPhotoId(next.id);
      } else if (e.key === 'ArrowLeft' && currentAlbumPhotos.length > 1) {
        const prev =
          currentAlbumPhotos[
            (activeViewerIndex - 1 + currentAlbumPhotos.length) % currentAlbumPhotos.length
          ];
        setViewerPhotoId(prev.id);
      } else if (e.key.toLowerCase() === 'f') {
        toggleFavorite(viewerPhoto.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerPhoto, currentAlbumPhotos, activeViewerIndex, toggleFavorite]);

  // Viewer swipe
  const onViewerPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swipeStartRef.current = e.clientX;
  };
  const onViewerPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (swipeStartRef.current === null || currentAlbumPhotos.length < 2) return;
    const delta = e.clientX - swipeStartRef.current;
    swipeStartRef.current = null;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) {
      setViewerPhotoId(
        currentAlbumPhotos[(activeViewerIndex + 1) % currentAlbumPhotos.length].id,
      );
    } else {
      setViewerPhotoId(
        currentAlbumPhotos[
          (activeViewerIndex - 1 + currentAlbumPhotos.length) % currentAlbumPhotos.length
        ].id,
      );
    }
  };

  // Save & export recap
  const toggleRecapPhoto = (photoId: string) => {
    setRecapPhotoIds((prev) => {
      if (prev.includes(photoId)) return prev.filter((id) => id !== photoId);
      if (prev.length >= 4) {
        announce('Recap compositions support up to 4 frames. Deselect one to swap.', true);
        return prev;
      }
      return [...prev, photoId];
    });
  };

  const saveRecapMeta = () => {
    if (!activeAlbum) return;
    setState((prev) => ({
      ...prev,
      albums: prev.albums.map((a) =>
        a.id === activeAlbum.id
          ? {
              ...a,
              recap: {
                title: recapTitle.trim() || a.title,
                subtitle: recapSubtitle.trim(),
                layout: recapLayout,
                photoIds: recapPhotoIds,
                updatedAt: Date.now(),
              },
              updatedAt: Date.now(),
            }
          : a,
      ),
      activity: pushActivity(prev, {
        type: 'recap',
        actorId: prev.activeContributorId,
        albumId: activeAlbum.id,
        summary: `Saved recap "${recapTitle.trim() || activeAlbum.title}" (${recapPhotoIds.length} frames).`,
      }),
    }));
    announce(`Saved recap for "${activeAlbum.title}".`);
  };

  const handleExportRecap = async () => {
    if (!activeAlbum) return;
    const chosen = recapPhotoIds
      .map((id) => state.photos.find((p) => p.id === id))
      .filter((p): p is RollPhoto => Boolean(p));
    if (chosen.length === 0) {
      announce('Select at least one photo before exporting a recap PNG.', true);
      return;
    }
    setExportingRecap(true);
    try {
      const pngBlob = await renderRecapPng({
        album: activeAlbum,
        title: recapTitle.trim() || activeAlbum.title,
        subtitle: recapSubtitle.trim(),
        layout: recapLayout,
        format: recapFormat,
        photos: chosen,
        resolveSrc: async (photo) => {
          if (photo.source === 'sample') return photo.src ?? null;
          const blob = await getRollBlob(photo.id);
          if (blob) return URL.createObjectURL(blob);
          return photo.thumb ?? null;
        },
      });
      const url = URL.createObjectURL(pngBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeAlbum.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'roll'}-${recapFormat}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setGuideDone((g) => ({ ...g, recapped: true }));
      saveRecapMeta();
      announce(
        recapFormat === 'story'
          ? 'Exported 1080×1920 phone story recap PNG.'
          : 'Exported 1080×1350 recap PNG.',
      );
    } catch (err) {
      announce(err instanceof Error ? err.message : 'Recap export failed.', true);
    } finally {
      setExportingRecap(false);
    }
  };

  // Reset demo
  const resetDemo = async () => {
    Object.values(blobUrlsRef.current).forEach((u) => URL.revokeObjectURL(u));
    blobUrlsRef.current = {};
    setBlobUrls({});
    setMissingBlobs({});
    try {
      await clearAllRollBlobs();
    } catch {
      // Ignore if IndexedDB unavailable
    }
    const fresh = createSeedState();
    setState(fresh);
    setActiveAlbumId(null);
    setSubView('none');
    setTab('home');
    announce('Reset ROLL to the initial sample albums.');
  };

  // Delete all user-created albums and uploads
  const deleteUserData = async () => {
    const userUploads = state.photos.filter((p) => p.source === 'upload');
    for (const p of userUploads) {
      try {
        await deleteRollBlob(p.id);
      } catch {
        // Ignore
      }
      const url = blobUrlsRef.current[p.id];
      if (url) {
        URL.revokeObjectURL(url);
        delete blobUrlsRef.current[p.id];
      }
    }
    setBlobUrls({});
    setMissingBlobs({});
    setState((prev) => ({
      ...prev,
      albums: prev.albums.filter((a) => a.isSample),
      photos: prev.photos.filter((p) => p.source === 'sample'),
      activity: [],
    }));
    setActiveAlbumId(null);
    setSubView('none');
    announce('Removed all imported photos and custom albums from this browser.');
  };

  const featuredAlbum =
    state.albums.find((a) => !a.revealLocked) ?? state.albums[0] ?? null;
  const userUploadCount = state.photos.filter((p) => p.source === 'upload').length;

  const trySampleRef = useRef<() => void>(() => {});
  trySampleRef.current = () => {
    if (featuredAlbum) {
      openAlbum(featuredAlbum.id);
      setStatus({ text: `Opened sample album "${featuredAlbum.title}" — your own albums were kept.` });
    }
  };
  useEffect(() => {
    const handler = (event: Event) => {
      const slug = (event as CustomEvent<{ slug?: string }>).detail?.slug;
      if (slug === 'roll') trySampleRef.current();
    };
    window.addEventListener('portfolio:try-sample', handler);
    return () => window.removeEventListener('portfolio:try-sample', handler);
  }, []);

  return (
    <div className="roll-shell">
      {/* Desktop side rail */}
      <aside className="roll-rail" aria-label="ROLL demo controls">
        <div className="roll-rail-brand">
          <div className="roll-wordmark">ROLL.</div>
          <p>Every perspective. One shared memory — interactive browser-local demo.</p>
        </div>

        <div className="roll-honest-badge">
          <span className="roll-honest-dot" aria-hidden="true" />
          <span>
            <strong>Local demo only.</strong> Albums and imported photos stay in your browser
            (IndexedDB + localStorage). Nothing uploads or syncs across devices.
          </span>
        </div>

        <div className="roll-rail-card">
          <span className="roll-rail-label">Demo Friends · Active contributor</span>
          <div className="roll-contributor-list">
            {DEMO_CONTRIBUTORS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`roll-contributor-btn ${state.activeContributorId === c.id ? 'is-active' : ''}`}
                aria-pressed={state.activeContributorId === c.id}
                onClick={() => switchContributor(c.id)}
              >
                <Avatar contributor={c} />
                <span className="roll-contributor-meta">
                  <strong>{c.name}</strong>
                  <span>{c.role}</span>
                </span>
              </button>
            ))}
          </div>
          <p style={{ margin: 0, fontSize: 11, lineHeight: 1.45, color: 'var(--roll-muted)' }}>
            Switch contributors to simulate how friends add frames, favorite, and react inside one
            shared album.
          </p>
        </div>

        <div className="roll-rail-links">
          <button
            type="button"
            className="roll-btn roll-btn--sm"
            style={{ width: '100%' }}
            onClick={() => void resetDemo()}
          >
            Reset demo
          </button>
          <Link href="/projects/roll">Read ROLL case study ↗</Link>
          <Link href="/mobile/roll">Explore mobile concept presentation ↗</Link>
        </div>
      </aside>

      {/* Main interactive mobile-first frame */}
      <section className="roll-app-frame" aria-label="ROLL application">
        <header className="roll-topbar">
          <div className="roll-topbar-left">
            {subView !== 'none' ? (
              <button
                type="button"
                className="roll-btn roll-btn--sm"
                onClick={() => {
                  if (subView === 'recap') setSubView('album');
                  else {
                    setSubView('none');
                    setViewerPhotoId(null);
                  }
                }}
              >
                ← Back
              </button>
            ) : (
              <span className="roll-topbar-brand">ROLL.</span>
            )}
            <h2 className="roll-topbar-title">
              {subView === 'recap' && activeAlbum
                ? `Recap · ${activeAlbum.title}`
                : subView === 'album' && activeAlbum
                  ? activeAlbum.title
                  : tab === 'home'
                    ? 'Home'
                    : tab === 'albums'
                      ? 'Albums'
                      : tab === 'activity'
                        ? 'Activity'
                        : 'You & Settings'}
            </h2>
          </div>

          <div className="roll-topbar-actions">
            <button
              type="button"
              className="roll-active-pill"
              onClick={() => {
                setSubView('none');
                setTab('you');
              }}
              aria-label={`Active demo friend: ${activeContributor.name}. Tap to switch.`}
            >
              <Avatar contributor={activeContributor} size="sm" />
              <span>{activeContributor.name}</span>
            </button>
            {subView === 'none' && (
              <button
                type="button"
                className="roll-btn roll-btn--primary roll-btn--sm"
                onClick={openCreateModal}
              >
                + New album
              </button>
            )}
          </div>
        </header>

        {status && (
          <div
            role="status"
            aria-live="polite"
            className={`roll-status-banner ${status.isError ? 'is-error' : ''}`}
          >
            <span>{status.text}</span>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => setStatus(null)}
            >
              ×
            </button>
          </div>
        )}

        {/* Short optional guided path */}
        {showGuide && (
          <div className="roll-guide-bar" role="region" aria-label="Optional ROLL demo guide">
            <div className="roll-guide-steps">
              <button
                type="button"
                className={guideDone.added ? 'is-done' : ''}
                onClick={() => {
                  const target = activeAlbum ?? state.albums.find((a) => !a.revealLocked) ?? state.albums[0];
                  if (target) {
                    openAlbum(target.id);
                    setTimeout(() => fileInputRef.current?.click(), 120);
                  }
                }}
              >
                {guideDone.added ? '✓ ' : '1. '}Add photos
              </button>
              <button
                type="button"
                className={guideDone.switched ? 'is-done' : ''}
                onClick={() => {
                  const idx = DEMO_CONTRIBUTORS.findIndex((c) => c.id === state.activeContributorId);
                  switchContributor(DEMO_CONTRIBUTORS[(idx + 1) % DEMO_CONTRIBUTORS.length].id);
                }}
              >
                {guideDone.switched ? '✓ ' : '2. '}Switch friends
              </button>
              <button
                type="button"
                className={guideDone.revealed ? 'is-done' : ''}
                onClick={() => {
                  const locked = state.albums.find((a) => a.revealLocked) ?? state.albums.find((a) => a.revealEnabled);
                  if (locked) {
                    openAlbum(locked.id);
                  }
                }}
              >
                {guideDone.revealed ? '✓ ' : '3. '}Reveal
              </button>
              <button
                type="button"
                className={guideDone.recapped ? 'is-done' : ''}
                onClick={() => {
                  const target = activeAlbum ?? featuredAlbum;
                  if (target) openRecap(target);
                }}
              >
                {guideDone.recapped ? '✓ ' : '4. '}Save recap
              </button>
            </div>
            <button
              type="button"
              className="roll-guide-hide"
              onClick={() => setShowGuide(false)}
              aria-label="Hide guided path"
            >
              Hide
            </button>
          </div>
        )}

        <div className="roll-body">
          {/* SUBVIEW: ALBUM DETAIL */}
          {subView === 'album' && activeAlbum && (
            <>
              <div className="roll-album-hero">
                <img
                  src={getAlbumCoverSrc(activeAlbum)}
                  alt=""
                  style={
                    activeAlbum.revealLocked
                      ? { filter: 'blur(12px) brightness(0.45)', transform: 'scale(1.06)' }
                      : { filter: 'brightness(0.75)' }
                  }
                />
                <div className="roll-featured-scrim" />
                <div className="roll-album-hero-inner">
                  <p className="roll-kicker">
                    {activeAlbum.isSample ? 'Sample album' : 'Local album'} ·{' '}
                    {formatDate(activeAlbum.eventDate)}
                  </p>
                  <h2>{activeAlbum.title}</h2>
                  {activeAlbum.description && <p>{activeAlbum.description}</p>}
                  <div className="roll-album-hero-row">
                    <div className="roll-album-meta">
                      <AvatarStack memberIds={activeAlbum.memberIds} />
                      <span>
                        {(albumPhotosMap.get(activeAlbum.id) ?? []).length}{' '}
                        {(albumPhotosMap.get(activeAlbum.id) ?? []).length === 1
                          ? 'photo'
                          : 'photos'}
                      </span>
                      {activeAlbum.revealLocked && (
                        <span className="roll-lock-pill" style={{ position: 'static' }}>
                          Reveal locked
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      <button
                        type="button"
                        className="roll-btn roll-btn--primary roll-btn--sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                      >
                        {uploading ? 'Importing…' : '+ Add photos'}
                      </button>
                      <button
                        type="button"
                        className="roll-btn roll-btn--sm"
                        onClick={() => openRecap(activeAlbum)}
                      >
                        Create recap
                      </button>
                      <button
                        type="button"
                        className="roll-btn roll-btn--sm"
                        onClick={() => openEditModal(activeAlbum)}
                      >
                        Settings
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                hidden
                aria-label="Import photographs into this album"
                onChange={(e) => {
                  if (e.target.files) void handleImportFiles(e.target.files);
                }}
              />

              {/* Drag and drop import bar with live progress & skipped error list */}
              <div
                className={`roll-dropzone ${dragOver ? 'is-dragover' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
              >
                <span>
                  Adding as <strong style={{ color: activeContributor.color }}>{activeContributor.name}</strong> (simulated
                  friend) · Drop JPEG, PNG, or WebP images. Photos stay in this browser.
                </span>
                <button
                  type="button"
                  className="roll-btn roll-btn--sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? 'Importing…' : 'Choose files'}
                </button>
              </div>
              {importProgress && (
                <div className="roll-import-progress" role="status" aria-live="polite">
                  <div className="roll-import-progress-head">
                    <span>
                      Importing {importProgress.current} of {importProgress.total}: {importProgress.fileName}
                    </span>
                    <span>{Math.round((importProgress.current / importProgress.total) * 100)}%</span>
                  </div>
                  <div className="roll-import-track">
                    <div
                      className="roll-import-fill"
                      style={{ width: `${Math.round((importProgress.current / importProgress.total) * 100)}%` }}
                    />
                  </div>
                </div>
              )}
              {importErrors.length > 0 && (
                <div className="roll-import-errors" role="alert">
                  <strong>Skipped {importErrors.length} {importErrors.length === 1 ? 'file' : 'files'}:</strong>
                  <ul>
                    {importErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Delayed Reveal locked state with undeveloped actual frames & countdown */}
              {activeAlbum.revealLocked ? (
                <div className="roll-reveal-panel">
                  <p className="roll-kicker">Delayed Reveal demo · Countdown {formatCountdown(revealCountdownSec)}</p>
                  <div className="roll-reveal-frames">
                    {(albumPhotosMap.get(activeAlbum.id) ?? []).slice(0, 4).map((p) => {
                      const src = getPhotoSrc(p);
                      const owner = getContributor(p.contributorId);
                      return (
                        <div key={p.id} className="roll-reveal-slot is-undeveloped">
                          {src && <img src={src} alt="" aria-hidden="true" />}
                          <span className="roll-reveal-owner">
                            <i style={{ background: owner.color }} />
                            {owner.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <h3>
                    {(albumPhotosMap.get(activeAlbum.id) ?? []).length} undeveloped frames waiting
                  </h3>
                  <p>
                    Friends’ photos stay blurred until the countdown ends. Demo friends are simulated and photos stay
                    in this browser — unlock immediately to watch each frame develop.
                  </p>
                  <button
                    type="button"
                    className="roll-btn roll-btn--primary"
                    onClick={() => triggerReveal(activeAlbum)}
                  >
                    Reveal now
                  </button>
                </div>
              ) : (
                <>
                  {developing && developing.albumId === activeAlbum.id && (
                    <div className="roll-develop-banner" role="status" aria-live="polite">
                      <div>
                        <strong>
                          Developing frame {developing.revealedCount} of {developing.total}…
                        </strong>
                        <span>Photos appear one by one before settling into the shared grid.</span>
                      </div>
                      <button type="button" className="roll-btn roll-btn--sm" onClick={skipRevealAnimation}>
                        Skip
                      </button>
                    </div>
                  )}
                  {/* Contributor filter & sort */}
                  <div className="roll-toolbar">
                    <div className="roll-chips" role="group" aria-label="Filter by contributor">
                      <button
                        type="button"
                        className={`roll-chip ${contributorFilter === 'all' ? 'is-active' : ''}`}
                        onClick={() => setContributorFilter('all')}
                      >
                        All ({(albumPhotosMap.get(activeAlbum.id) ?? []).length})
                      </button>
                      {DEMO_CONTRIBUTORS.map((c) => {
                        const count = (albumPhotosMap.get(activeAlbum.id) ?? []).filter(
                          (p) => p.contributorId === c.id,
                        ).length;
                        if (count === 0) return null;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            className={`roll-chip ${contributorFilter === c.id ? 'is-active' : ''}`}
                            onClick={() => setContributorFilter(c.id)}
                          >
                            {c.name} ({count})
                          </button>
                        );
                      })}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <label htmlFor="roll-sort" className="sr-only">
                        Sort photos
                      </label>
                      <select
                        id="roll-sort"
                        className="roll-select"
                        value={sortMode}
                        onChange={(e) => setSortMode(e.target.value as SortMode)}
                      >
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                        <option value="favorites">Most favorited</option>
                      </select>
                      {activeAlbum.revealEnabled && (
                        <button
                          type="button"
                          className="roll-btn roll-btn--sm"
                          onClick={() => relockReveal(activeAlbum)}
                        >
                          Replay Reveal
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Gallery */}
                  {currentAlbumPhotos.length === 0 ? (
                    <div className="roll-empty">
                      <h4>No photos yet</h4>
                      <p>
                        Add JPEG, PNG, or WebP photographs from your device as{' '}
                        <strong>{activeContributor.name}</strong> to fill this album.
                      </p>
                      <button
                        type="button"
                        className="roll-btn roll-btn--primary roll-btn--sm"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        + Add photos
                      </button>
                    </div>
                  ) : (
                    <div className="roll-photo-grid">
                      {currentAlbumPhotos.map((photo, idx) => {
                        const src = getPhotoSrc(photo);
                        const contributor = getContributor(photo.contributorId);
                        const isFav = photo.favoritedBy.includes(state.activeContributorId);
                        const isDevelopingLocked =
                          developing &&
                          developing.albumId === activeAlbum.id &&
                          idx >= developing.revealedCount;
                        return (
                          <button
                            key={photo.id}
                            type="button"
                            className={`roll-photo-tile ${isDevelopingLocked ? 'is-developing' : 'is-developed'}`}
                            style={{ '--roll-owner': contributor.color } as React.CSSProperties}
                            onClick={() => setViewerPhotoId(photo.id)}
                            aria-label={`Open ${photo.name} by ${contributor.name}${photo.favoritedBy.length ? `, ${photo.favoritedBy.length} favorites` : ''}`}
                          >
                            {src && !missingBlobs[photo.id] ? (
                              <img src={src} alt={photo.caption || photo.name} />
                            ) : (
                              <span className="roll-photo-missing">
                                <strong>Image unavailable</strong>
                                <span>{photo.name}</span>
                              </span>
                            )}
                            <span className="roll-photo-overlay">
                              <span
                                className="roll-owner-pill"
                                style={{ background: contributor.color, color: contributor.textColor }}
                              >
                                {contributor.name}
                              </span>
                              {photo.favoritedBy.length > 0 && (
                                <span
                                  className="roll-photo-fav-dot"
                                  aria-hidden="true"
                                  style={isFav ? { background: '#e9a16b', color: '#171310' } : undefined}
                                >
                                  ♥ {photo.favoritedBy.length}
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* SUBVIEW: RECAP COMPOSER */}
          {subView === 'recap' && activeAlbum && (
            <div className="roll-recap-grid">
              <div className="roll-recap-preview">
                <div className="roll-recap-preview-head">
                  <p className="roll-kicker">ROLL · Shared Recap Preview</p>
                  <h4>{recapTitle || activeAlbum.title}</h4>
                  <p>{recapSubtitle || formatDate(activeAlbum.eventDate)}</p>
                </div>

                {recapPhotoIds.length === 0 ? (
                  <div className="roll-empty" style={{ padding: '28px 16px' }}>
                    <p>Select 1 to 4 frames from the right to build your recap.</p>
                  </div>
                ) : (
                  <div className={`roll-recap-canvas layout-${recapLayout}`}>
                    {recapPhotoIds.map((id) => {
                      const p = state.photos.find((item) => item.id === id);
                      if (!p) return null;
                      const src = getPhotoSrc(p);
                      return (
                        <div key={id} className="roll-recap-slot">
                          {src ? <img src={src} alt={p.caption || p.name} /> : null}
                        </div>
                      );
                    })}
                  </div>
                )}

                <p style={{ margin: 0, fontSize: 11, color: 'var(--roll-muted)' }}>
                  Exports a {recapFormat === 'story' ? '1080×1920 phone story' : '1080×1350 post'} PNG rendered locally
                  in this browser.
                </p>
              </div>

              <div style={{ display: 'grid', gap: 16 }}>
                <div className="roll-field">
                  <label htmlFor="recap-title">Recap title</label>
                  <input
                    id="recap-title"
                    className="roll-input"
                    value={recapTitle}
                    onChange={(e) => setRecapTitle(e.target.value)}
                  />
                </div>
                <div className="roll-field">
                  <label htmlFor="recap-sub">Subtitle</label>
                  <input
                    id="recap-sub"
                    className="roll-input"
                    value={recapSubtitle}
                    onChange={(e) => setRecapSubtitle(e.target.value)}
                  />
                </div>
                <div className="roll-field">
                  <label>Export size</label>
                  <div className="roll-chips">
                    <button
                      type="button"
                      className={`roll-chip ${recapFormat === 'story' ? 'is-active' : ''}`}
                      onClick={() => setRecapFormat('story')}
                    >
                      Phone Story (9:16)
                    </button>
                    <button
                      type="button"
                      className={`roll-chip ${recapFormat === 'post' ? 'is-active' : ''}`}
                      onClick={() => setRecapFormat('post')}
                    >
                      Post (4:5)
                    </button>
                  </div>
                </div>
                <div className="roll-field">
                  <label>Layout</label>
                  <div className="roll-chips">
                    {(
                      [
                        { id: 'editorial', label: 'Editorial Trio' },
                        { id: 'grid', label: 'Contact Grid' },
                        { id: 'stack', label: 'Hero Stack' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`roll-chip ${recapLayout === opt.id ? 'is-active' : ''}`}
                        onClick={() => setRecapLayout(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="roll-field">
                  <label>Select frames ({recapPhotoIds.length} / 4)</label>
                  {(albumPhotosMap.get(activeAlbum.id) ?? []).length === 0 ? (
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--roll-muted)' }}>
                      This album has no photos yet. Go back to add photos first.
                    </p>
                  ) : (
                    <div className="roll-recap-picker">
                      {(albumPhotosMap.get(activeAlbum.id) ?? []).map((p) => {
                        const order = recapPhotoIds.indexOf(p.id);
                        const src = getPhotoSrc(p);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            className={`roll-pick-tile ${order >= 0 ? 'is-selected' : ''}`}
                            aria-pressed={order >= 0}
                            aria-label={`Select ${p.name} for recap`}
                            onClick={() => toggleRecapPhoto(p.id)}
                          >
                            {src && <img src={src} alt="" />}
                            {order >= 0 && <span className="roll-pick-order">{order + 1}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <button
                    type="button"
                    className="roll-btn roll-btn--primary"
                    onClick={handleExportRecap}
                    disabled={exportingRecap}
                  >
                    {exportingRecap ? 'Rendering PNG…' : 'Export Recap PNG'}
                  </button>
                  <button type="button" className="roll-btn" onClick={saveRecapMeta}>
                    Save draft
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: HOME */}
          {subView === 'none' && tab === 'home' && (
            <>
              <div className="roll-welcome">
                <p className="roll-kicker">Interactive browser-local demo</p>
                <h2>All your favorite moments. Together.</h2>
                <p>
                  Friends shown here are simulated. All albums and photos stay in this browser —
                  nothing uploads or syncs across devices.
                </p>
                <div className="roll-welcome-actions">
                  <button
                    type="button"
                    className="roll-btn roll-btn--primary"
                    onClick={openCreateModal}
                  >
                    Create Album
                  </button>
                  {featuredAlbum && (
                    <button
                      type="button"
                      className="roll-btn"
                      onClick={() => openAlbum(featuredAlbum.id)}
                    >
                      Explore Demo Album
                    </button>
                  )}
                </div>
              </div>

              {featuredAlbum && (
                <div>
                  <div className="roll-section-head" style={{ marginBottom: 12 }}>
                    <h3>Featured album</h3>
                    <button
                      type="button"
                      className="roll-link-btn"
                      onClick={() => openAlbum(featuredAlbum.id)}
                    >
                      Open gallery →
                    </button>
                  </div>
                  <button
                    type="button"
                    className="roll-featured-card"
                    onClick={() => openAlbum(featuredAlbum.id)}
                  >
                    <img src={getAlbumCoverSrc(featuredAlbum)} alt="" />
                    <div className="roll-featured-scrim" />
                    <div className="roll-featured-content">
                      <span className="roll-kicker">
                        {featuredAlbum.isSample ? 'Sample album' : 'Your album'} ·{' '}
                        {formatDate(featuredAlbum.eventDate)}
                      </span>
                      <h3>{featuredAlbum.title}</h3>
                      <div className="roll-featured-meta">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <AvatarStack memberIds={featuredAlbum.memberIds} />
                          <span>
                            {(albumPhotosMap.get(featuredAlbum.id) ?? []).length} photos
                          </span>
                        </span>
                        <span>
                          {featuredAlbum.revealLocked ? 'Reveal ready' : 'View roll →'}
                        </span>
                      </div>
                    </div>
                  </button>
                </div>
              )}

              <div>
                <div className="roll-section-head" style={{ marginBottom: 12 }}>
                  <h3>Recent albums</h3>
                  <button
                    type="button"
                    className="roll-link-btn"
                    onClick={() => setTab('albums')}
                  >
                    View all ({state.albums.length})
                  </button>
                </div>
                <div className="roll-album-grid">
                  {state.albums.slice(0, 4).map((album) => {
                    const count = (albumPhotosMap.get(album.id) ?? []).length;
                    return (
                      <button
                        key={album.id}
                        type="button"
                        className="roll-album-card"
                        onClick={() => openAlbum(album.id)}
                      >
                        <div className={`roll-album-thumb ${album.revealLocked ? 'is-locked' : ''}`}>
                          <img src={getAlbumCoverSrc(album)} alt="" />
                          {album.revealLocked && (
                            <span className="roll-lock-pill">Hidden until Reveal</span>
                          )}
                        </div>
                        <div className="roll-album-info">
                          <strong>{album.title}</strong>
                          <span>
                            {count} {count === 1 ? 'photo' : 'photos'} · {formatDate(album.eventDate)}
                          </span>
                          <span className="roll-album-tag">
                            {album.isSample ? 'Sample demo' : 'Local album'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* TAB: ALBUMS */}
          {subView === 'none' && tab === 'albums' && (
            <>
              <div className="roll-toolbar">
                <label htmlFor="roll-album-search" className="sr-only">
                  Search albums
                </label>
                <input
                  id="roll-album-search"
                  className="roll-input"
                  style={{ maxWidth: 320 }}
                  placeholder="Search albums…"
                  value={albumQuery}
                  onChange={(e) => setAlbumQuery(e.target.value)}
                />
                <button
                  type="button"
                  className="roll-btn roll-btn--primary roll-btn--sm"
                  onClick={openCreateModal}
                >
                  + Create Album
                </button>
              </div>

              {filteredAlbums.length === 0 ? (
                <div className="roll-empty">
                  <h4>No matching albums</h4>
                  <p>Try clearing your search or create a brand-new local album.</p>
                </div>
              ) : (
                <div className="roll-album-grid">
                  {filteredAlbums.map((album) => {
                    const count = (albumPhotosMap.get(album.id) ?? []).length;
                    return (
                      <button
                        key={album.id}
                        type="button"
                        className="roll-album-card"
                        onClick={() => openAlbum(album.id)}
                      >
                        <div className={`roll-album-thumb ${album.revealLocked ? 'is-locked' : ''}`}>
                          <img src={getAlbumCoverSrc(album)} alt="" />
                          {album.revealLocked && (
                            <span className="roll-lock-pill">Hidden until Reveal</span>
                          )}
                        </div>
                        <div className="roll-album-info">
                          <strong>{album.title}</strong>
                          <span>
                            {count} {count === 1 ? 'photo' : 'photos'} · {formatDate(album.eventDate)}
                          </span>
                          <span className="roll-album-tag">
                            {album.isSample ? 'Sample demo' : 'Custom album'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB: ACTIVITY */}
          {subView === 'none' && tab === 'activity' && (
            <>
              <div className="roll-section-head">
                <h3>Local activity</h3>
                <span style={{ fontSize: 12, color: 'var(--roll-muted)' }}>
                  {state.activity.length} recorded events
                </span>
              </div>
              {state.activity.length === 0 ? (
                <div className="roll-empty">
                  <h4>No activity yet</h4>
                  <p>Create an album, import photos, favorite a frame, or trigger Reveal.</p>
                </div>
              ) : (
                <div className="roll-activity-list">
                  {state.activity.map((item) => {
                    const actor = getContributor(item.actorId);
                    return (
                      <div key={item.id} className="roll-activity-item">
                        <Avatar contributor={actor} />
                        <div>
                          <strong>{actor.name}</strong>
                          <p>{item.summary}</p>
                          <small>{relativeTime(item.createdAt)}</small>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB: YOU & SETTINGS */}
          {subView === 'none' && tab === 'you' && (
            <div style={{ display: 'grid', gap: 16 }}>
              <div className="roll-settings-card">
                <h3>Demo Friends — Active contributor</h3>
                <p>
                  Choose who you are contributing as. Adding photos, favoriting, and reacting will
                  update album state under this contributor locally.
                </p>
                <div className="roll-contributor-list">
                  {DEMO_CONTRIBUTORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`roll-contributor-btn ${state.activeContributorId === c.id ? 'is-active' : ''}`}
                      aria-pressed={state.activeContributorId === c.id}
                      onClick={() => switchContributor(c.id)}
                    >
                      <Avatar contributor={c} />
                      <span className="roll-contributor-meta">
                        <strong>{c.name}</strong>
                        <span>{c.role}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="roll-settings-card">
                <h3>Privacy & local storage</h3>
                <p>
                  Currently storing <strong>{state.albums.length} albums</strong> and{' '}
                  <strong>{userUploadCount} imported photos</strong> inside this browser
                  (IndexedDB + localStorage). Real multi-user shared albums would require
                  authenticated accounts, server permissions, private cloud storage, and
                  cross-device sync.
                </p>
                <p style={{ color: 'var(--roll-body)' }}>
                  Clearing browser site data deletes your custom albums and imported photographs.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <button
                    type="button"
                    className="roll-btn roll-btn--danger roll-btn--sm"
                    onClick={deleteUserData}
                  >
                    Delete my imports & custom albums
                  </button>
                  <button
                    type="button"
                    className="roll-btn roll-btn--sm"
                    onClick={resetDemo}
                  >
                    Reset sample demo
                  </button>
                </div>
              </div>

              <div className="roll-settings-card">
                <h3>Explore ROLL</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <Link className="roll-btn roll-btn--sm" href="/projects/roll">
                    Read Case Study ↗
                  </Link>
                  <Link className="roll-btn roll-btn--sm" href="/mobile/roll">
                    Mobile Concept Presentation ↗
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom navigation */}
        <nav className="roll-tabbar" aria-label="ROLL navigation">
          {(
            [
              { id: 'home', label: 'Home' },
              { id: 'albums', label: 'Albums' },
              { id: 'activity', label: 'Activity' },
              { id: 'you', label: 'You' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={subView === 'none' && tab === item.id ? 'is-active' : ''}
              aria-current={subView === 'none' && tab === item.id ? 'page' : undefined}
              onClick={() => {
                setSubView('none');
                setViewerPhotoId(null);
                setTab(item.id);
              }}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </section>

      {/* CREATE / EDIT ALBUM MODAL */}
      {albumModal && (
        <div
          className="roll-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="roll-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAlbumModal(null);
          }}
        >
          <form className="roll-dialog" onSubmit={submitAlbumModal}>
            <div className="roll-dialog-head">
              <h2 id="roll-modal-title">
                {albumModal === 'create' ? 'Create album' : 'Album settings'}
              </h2>
              <button
                type="button"
                className="roll-btn roll-btn--icon"
                aria-label="Close dialog"
                onClick={() => setAlbumModal(null)}
              >
                ×
              </button>
            </div>

            <div className="roll-field">
              <label htmlFor="roll-album-title">Album title</label>
              <input
                id="roll-album-title"
                className="roll-input"
                placeholder="e.g. Graduation Weekend"
                value={albumTitle}
                onChange={(e) => setAlbumTitle(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="roll-field">
              <label htmlFor="roll-album-desc">Description (optional)</label>
              <textarea
                id="roll-album-desc"
                className="roll-textarea"
                placeholder="A quiet note about this event or trip."
                value={albumDesc}
                onChange={(e) => setAlbumDesc(e.target.value)}
              />
            </div>

            <div className="roll-field">
              <label htmlFor="roll-album-date">Event date</label>
              <input
                id="roll-album-date"
                type="date"
                className="roll-input"
                value={albumDate}
                onChange={(e) => setAlbumDate(e.target.value)}
              />
            </div>

            <div className="roll-field">
              <label>Cover photo</label>
              <div className="roll-cover-grid">
                {ROLL_COVER_PRESETS.map((preset) => (
                  <button
                    key={preset.src}
                    type="button"
                    className={`roll-cover-opt ${albumCover === preset.src ? 'is-selected' : ''}`}
                    aria-label={`Choose cover: ${preset.label}`}
                    aria-pressed={albumCover === preset.src}
                    onClick={() => setAlbumCover(preset.src)}
                  >
                    <img src={preset.src} alt="" />
                  </button>
                ))}
              </div>
            </div>

            <div className="roll-toggle-row">
              <div>
                <strong>Delayed Reveal demo</strong>
                <span>Keep frames hidden behind the Reveal screen until you unlock them.</span>
              </div>
              <input
                type="checkbox"
                aria-label="Enable delayed Reveal demo"
                checked={albumReveal}
                onChange={(e) => setAlbumReveal(e.target.checked)}
                style={{ width: 20, height: 20, accentColor: '#e9a16b' }}
              />
            </div>

            {albumModal === 'edit' && activeAlbum && (
              <div
                style={{
                  paddingTop: 10,
                  borderTop: '1px solid var(--roll-line)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                {confirmDeleteAlbum ? (
                  <>
                    <span style={{ fontSize: 12, color: 'var(--roll-danger)' }}>
                      Delete this album and its photos locally?
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="roll-btn roll-btn--sm"
                        onClick={() => setConfirmDeleteAlbum(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="roll-btn roll-btn--danger roll-btn--sm"
                        onClick={deleteActiveAlbum}
                      >
                        Confirm delete
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    className="roll-btn roll-btn--danger roll-btn--sm"
                    onClick={() => setConfirmDeleteAlbum(true)}
                  >
                    Delete album
                  </button>
                )}
              </div>
            )}

            <div className="roll-dialog-actions">
              <button
                type="button"
                className="roll-btn"
                onClick={() => setAlbumModal(null)}
              >
                Cancel
              </button>
              <button type="submit" className="roll-btn roll-btn--primary">
                {albumModal === 'create' ? 'Create Album' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FULLSCREEN PHOTO VIEWER */}
      {viewerPhoto && (
        <div
          className="roll-viewer"
          role="dialog"
          aria-modal="true"
          aria-label={`Photo viewer: ${viewerPhoto.name}`}
          onPointerDown={onViewerPointerDown}
          onPointerUp={onViewerPointerUp}
        >
          <header className="roll-viewer-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <Avatar contributor={getContributor(viewerPhoto.contributorId)} size="sm" />
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: 13 }}>
                  {getContributor(viewerPhoto.contributorId).name}
                </strong>
                <span style={{ fontSize: 11, color: 'var(--roll-muted)' }}>
                  {activeViewerIndex + 1} / {currentAlbumPhotos.length} · {viewerPhoto.name}
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="roll-btn roll-btn--sm"
                onClick={() => downloadPhoto(viewerPhoto)}
              >
                Download
              </button>
              <button
                type="button"
                className="roll-btn roll-btn--danger roll-btn--sm"
                onClick={() => deleteSinglePhoto(viewerPhoto)}
              >
                Remove
              </button>
              <button
                type="button"
                className="roll-btn roll-btn--sm"
                onClick={() => setViewerPhotoId(null)}
                aria-label="Close photo viewer"
              >
                Close
              </button>
            </div>
          </header>

          <div className="roll-viewer-stage">
            {currentAlbumPhotos.length > 1 && (
              <button
                type="button"
                className="roll-viewer-nav is-prev"
                aria-label="Previous photo"
                onClick={() =>
                  setViewerPhotoId(
                    currentAlbumPhotos[
                      (activeViewerIndex - 1 + currentAlbumPhotos.length) %
                        currentAlbumPhotos.length
                    ].id,
                  )
                }
              >
                ‹
              </button>
            )}
            {(() => {
              const src = getPhotoSrc(viewerPhoto);
              if (src && !missingBlobs[viewerPhoto.id]) {
                return <img src={src} alt={viewerPhoto.caption || viewerPhoto.name} />;
              }
              return (
                <div className="roll-empty">
                  <h4>Image file unavailable</h4>
                  <p>
                    The local blob for “{viewerPhoto.name}” could not be loaded from browser
                    storage. You can remove this entry from the album.
                  </p>
                </div>
              );
            })()}
            {currentAlbumPhotos.length > 1 && (
              <button
                type="button"
                className="roll-viewer-nav is-next"
                aria-label="Next photo"
                onClick={() =>
                  setViewerPhotoId(
                    currentAlbumPhotos[(activeViewerIndex + 1) % currentAlbumPhotos.length].id,
                  )
                }
              >
                ›
              </button>
            )}
          </div>

          <footer className="roll-viewer-bottom">
            <div className="roll-viewer-meta">
              <div>
                <span style={{ fontSize: 13, color: 'var(--roll-body)' }}>
                  {viewerPhoto.caption ||
                    `Added by ${getContributor(viewerPhoto.contributorId).name} (${viewerPhoto.source === 'sample' ? 'sample demo frame' : 'local import'})`}
                </span>
                {viewerPhoto.credit && (
                  <div style={{ fontSize: 11, color: 'var(--roll-muted)' }}>
                    {viewerPhoto.credit}
                  </div>
                )}
              </div>
              <button
                type="button"
                className={`roll-btn roll-btn--sm ${viewerPhoto.favoritedBy.includes(state.activeContributorId) ? 'roll-btn--primary' : ''}`}
                aria-pressed={viewerPhoto.favoritedBy.includes(state.activeContributorId)}
                onClick={() => toggleFavorite(viewerPhoto.id)}
              >
                {viewerPhoto.favoritedBy.includes(state.activeContributorId)
                  ? `♥ Favorited (${viewerPhoto.favoritedBy.length})`
                  : `♡ Favorite (${viewerPhoto.favoritedBy.length})`}
              </button>
            </div>
            <div className="roll-viewer-reactions" role="group" aria-label="Local demo reactions">
              {REACTION_KEYS.map((key) => {
                const list = viewerPhoto.reactions?.[key] ?? [];
                const active = list.includes(state.activeContributorId);
                return (
                  <button
                    key={key}
                    type="button"
                    className={`roll-react-btn ${active ? 'is-active' : ''}`}
                    aria-pressed={active}
                    aria-label={`${REACTION_META[key].label}: ${list.length}`}
                    onClick={() => toggleReaction(viewerPhoto.id, key)}
                  >
                    <span aria-hidden="true">{REACTION_META[key].symbol}</span>
                    <span>{list.length}</span>
                  </button>
                );
              })}
              <span style={{ fontSize: 11, color: 'var(--roll-muted)', marginLeft: 'auto' }}>
                ← → navigate · F favorite · Esc close
              </span>
            </div>
          </footer>
        </div>
      )}
    </div>
  );
}
