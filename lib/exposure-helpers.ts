import type { Photo, PhotoExif, ReviewState } from './creative-data';

const VALID_REVIEWS = new Set<ReviewState>(['pending', 'approved', 'revisions']);

export const escapeCsv = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;

export function formatBytes(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Disambiguate duplicate filenames cleanly: "photo.jpg" -> "photo (2).jpg" */
export function uniqueFilename(name: string, existingNames: Set<string>): string {
  const clean = name.trim() || 'photo.jpg';
  if (!existingNames.has(clean.toLowerCase())) {
    existingNames.add(clean.toLowerCase());
    return clean;
  }
  const dot = clean.lastIndexOf('.');
  const stem = dot > 0 ? clean.slice(0, dot) : clean;
  const ext = dot > 0 ? clean.slice(dot) : '';
  let n = 2;
  while (existingNames.has(`${stem} (${n})${ext}`.toLowerCase())) n++;
  const candidate = `${stem} (${n})${ext}`;
  existingNames.add(candidate.toLowerCase());
  return candidate;
}

function sanitizeExif(raw: unknown): PhotoExif | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const e = raw as Record<string, unknown>;
  const out: PhotoExif = {};
  if (typeof e.captureTime === 'string' && e.captureTime.trim()) out.captureTime = e.captureTime.slice(0, 64);
  if (typeof e.captureMs === 'number' && Number.isFinite(e.captureMs)) out.captureMs = e.captureMs;
  if (typeof e.lens === 'string' && e.lens.trim()) out.lens = e.lens.slice(0, 96);
  if (typeof e.shutter === 'string' && e.shutter.trim()) out.shutter = e.shutter.slice(0, 32);
  if (typeof e.aperture === 'string' && e.aperture.trim()) out.aperture = e.aperture.slice(0, 24);
  if (typeof e.iso === 'number' && Number.isFinite(e.iso) && e.iso > 0) out.iso = Math.round(e.iso);
  if (typeof e.focalLength === 'string' && e.focalLength.trim()) out.focalLength = e.focalLength.slice(0, 24);
  if (typeof e.camera === 'string' && e.camera.trim()) out.camera = e.camera.slice(0, 80);
  return Object.keys(out).length ? out : undefined;
}

/** Safe sanitization for restored localStorage metadata. */
export function sanitizePhotos(raw: unknown): Photo[] | null {
  if (!Array.isArray(raw)) return null;
  const cleaned: Photo[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    if (typeof p.id !== 'string' || typeof p.name !== 'string') continue;
    const source: 'demo' | 'upload' = p.source === 'upload' ? 'upload' : 'demo';
    const review: ReviewState =
      typeof p.review === 'string' && VALID_REVIEWS.has(p.review as ReviewState)
        ? (p.review as ReviewState)
        : 'pending';
    const rating =
      typeof p.rating === 'number' && Number.isFinite(p.rating)
        ? Math.max(0, Math.min(5, Math.round(p.rating)))
        : 0;
    const exif = sanitizeExif(p.exif);
    cleaned.push({
      id: p.id,
      name: p.name.slice(0, 140),
      src: typeof p.src === 'string' ? p.src : '',
      source,
      rating,
      picked: Boolean(p.picked),
      rejected: Boolean(p.rejected),
      inProofing: typeof p.inProofing === 'boolean' ? p.inProofing : undefined,
      review,
      caption: typeof p.caption === 'string' ? p.caption.slice(0, 240) : '',
      comment: typeof p.comment === 'string' ? p.comment.slice(0, 1000) : '',
      ...(typeof p.credit === 'string' ? { credit: p.credit } : {}),
      ...(typeof p.width === 'number' && p.width > 0 ? { width: p.width } : {}),
      ...(typeof p.height === 'number' && p.height > 0 ? { height: p.height } : {}),
      ...(typeof p.size === 'number' && p.size > 0 ? { size: p.size } : {}),
      ...(exif ? { exif } : {}),
      ...(typeof p.dhash === 'string' && /^[0-9a-f]{16}$/i.test(p.dhash) ? { dhash: p.dhash.toLowerCase() } : {}),
      ...(typeof p.sharpness === 'number' && Number.isFinite(p.sharpness) ? { sharpness: p.sharpness } : {}),
      ...(typeof p.hasThumb === 'boolean' ? { hasThumb: p.hasThumb } : {}),
    });
  }
  return cleaned.length ? cleaned : null;
}

export function buildManifestCsv(photos: Photo[], excludeRejected = true): string {
  const header = [
    'file',
    'caption',
    'rating',
    'selected',
    'rejected',
    'in_proofing',
    'client_decision',
    'client_note',
    'capture_time',
    'lens',
    'shutter',
    'aperture',
    'iso',
    'sharpness_score',
    'export_included',
  ]
    .map(escapeCsv)
    .join(',');
  const rows = photos.map((p) => {
    const inProof = p.inProofing ?? p.picked;
    const included = p.picked && (!excludeRejected || !p.rejected);
    return [
      p.name,
      p.caption,
      p.rating,
      p.picked ? 'yes' : 'no',
      p.rejected ? 'yes' : 'no',
      inProof ? 'yes' : 'no',
      p.review,
      p.comment,
      p.exif?.captureTime ?? '',
      p.exif?.lens ?? '',
      p.exif?.shutter ?? '',
      p.exif?.aperture ?? '',
      p.exif?.iso ?? '',
      typeof p.sharpness === 'number' ? Math.round(p.sharpness) : '',
      included ? 'yes' : 'no',
    ]
      .map(escapeCsv)
      .join(',');
  });
  return [header, ...rows].join('\r\n');
}

export type SessionBackup = {
  app: 'exposure';
  version: number;
  exportedAt: string;
  photos: Photo[];
};

export function buildSessionBackup(photos: Photo[]): string {
  const payload: SessionBackup = {
    app: 'exposure',
    version: 1,
    exportedAt: new Date().toISOString(),
    photos: photos.map((p) => (p.source === 'upload' ? { ...p, src: '', thumbSrc: undefined } : p)),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseSessionBackup(
  rawText: string
): { ok: true; photos: Photo[]; exportedAt: string } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'That file is not valid JSON. Choose an Exposure session backup (.json).' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup file must contain a JSON object.' };
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'exposure' || typeof obj.version !== 'number') {
    return { ok: false, error: 'This JSON file is not an Exposure session backup.' };
  }
  const photos = sanitizePhotos(obj.photos);
  if (!photos) {
    return { ok: false, error: 'Backup file does not contain any valid photo records.' };
  }
  return {
    ok: true,
    photos,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : '',
  };
}
