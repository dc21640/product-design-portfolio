import type { Photo, ReviewState } from './creative-data';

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
      included ? 'yes' : 'no',
    ]
      .map(escapeCsv)
      .join(',');
  });
  return [header, ...rows].join('\r\n');
}
