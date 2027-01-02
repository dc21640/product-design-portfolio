import type { Photo } from './creative-data';

export type DuplicateGroup = {
  id: string;
  reason: string;
  photoIds: string[];
  kind: 'similar' | 'burst';
};

export type BlurFlag = {
  photoId: string;
  sharpness: number;
  reason: string;
};

export type ShootAnalysis = {
  groups: DuplicateGroup[];
  groupByPhotoId: Map<string, DuplicateGroup>;
  blurFlags: Map<string, BlurFlag>;
  duplicatePhotoIds: Set<string>;
};

const POPCOUNT = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

/** Compute Hamming distance between two 16-char hex 64-bit perceptual hashes. */
export function hammingDistance(a?: string, b?: string): number {
  if (!a || !b || a.length !== b.length) return 64;
  let dist = 0;
  for (let i = 0; i < a.length; i += 1) {
    const x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    if (Number.isFinite(x)) dist += POPCOUNT[x & 0xf] ?? 0;
  }
  return dist;
}

/** Suggest-only browser analysis: groups near-duplicates & bursts and flags possibly soft/blurry frames.
 *  Never deletes, rejects, picks, or modifies any photo.
 */
export function analyzeShoot(photos: Photo[]): ShootAnalysis {
  const groups: DuplicateGroup[] = [];
  const groupByPhotoId = new Map<string, DuplicateGroup>();
  const duplicatePhotoIds = new Set<string>();
  const parent = new Map<string, string>();
  const reasons = new Map<string, { kind: 'similar' | 'burst'; reason: string }>();

  const find = (x: string): string => {
    let cur = x;
    while (parent.get(cur) !== cur) cur = parent.get(cur)!;
    let node = x;
    while (parent.get(node) !== cur) {
      const next = parent.get(node)!;
      parent.set(node, cur);
      node = next;
    }
    return cur;
  };
  const union = (a: string, b: string, kind: 'similar' | 'burst', reason: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return;
    parent.set(rb, ra);
    if (!reasons.has(ra) || kind === 'similar') reasons.set(ra, { kind, reason });
  };

  for (const p of photos) parent.set(p.id, p.id);

  // 1. Burst detection using EXIF captureMs within 3 seconds
  const timed = photos
    .filter((p) => typeof p.exif?.captureMs === 'number' && Number.isFinite(p.exif.captureMs))
    .sort((a, b) => (a.exif!.captureMs ?? 0) - (b.exif!.captureMs ?? 0));
  for (let i = 1; i < timed.length; i += 1) {
    const prev = timed[i - 1];
    const curr = timed[i];
    const gapMs = (curr.exif!.captureMs ?? 0) - (prev.exif!.captureMs ?? 0);
    if (gapMs >= 0 && gapMs <= 3000) {
      union(prev.id, curr.id, 'burst', `Burst sequence — captured ${(gapMs / 1000).toFixed(1)}s apart`);
    }
  }

  // 2. Near-duplicate detection using 64-bit dHash (compare up to 200 hashes cleanly with bucket + window)
  const hashed = photos.filter((p) => p.dhash && p.dhash.length === 16);
  const buckets = new Map<string, Photo[]>();
  for (const p of hashed) {
    // Prefix bucketing avoids O(n^2) blowup on 500+ photos while still checking neighboring sequences
    const key = p.dhash!.slice(0, 2);
    const list = buckets.get(key) ?? [];
    list.push(p);
    buckets.set(key, list);
  }
  const checkPair = (a: Photo, b: Photo) => {
    const dist = hammingDistance(a.dhash, b.dhash);
    if (dist <= 10) {
      const pct = Math.round(((64 - dist) / 64) * 100);
      union(a.id, b.id, 'similar', `Near-duplicate (~${pct}% visual match, hash distance ${dist}/64)`);
    }
  };
  for (const list of buckets.values()) {
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < Math.min(list.length, i + 40); j += 1) {
        checkPair(list[i], list[j]);
      }
    }
  }
  // Also compare adjacent items in library order so slight shifts across bucket boundaries are caught
  for (let i = 0; i < hashed.length; i += 1) {
    for (let j = i + 1; j < Math.min(hashed.length, i + 6); j += 1) {
      checkPair(hashed[i], hashed[j]);
    }
  }

  const membersByRoot = new Map<string, string[]>();
  for (const p of photos) {
    const root = find(p.id);
    const list = membersByRoot.get(root) ?? [];
    list.push(p.id);
    membersByRoot.set(root, list);
  }
  let groupNum = 1;
  for (const [root, ids] of membersByRoot.entries()) {
    if (ids.length < 2) continue;
    const meta = reasons.get(root) ?? { kind: 'similar', reason: 'Visually similar frames' };
    const group: DuplicateGroup = {
      id: `grp-${groupNum++}`,
      photoIds: ids,
      kind: meta.kind,
      reason: `${meta.reason} (${ids.length} frames). Suggestion only — review before picking or rejecting.`,
    };
    groups.push(group);
    for (const id of ids) {
      groupByPhotoId.set(id, group);
      duplicatePhotoIds.add(id);
    }
  }

  // 3. Soft / possibly blurry frame detection via Laplacian variance sharpness
  const scores = photos
    .map((p) => p.sharpness)
    .filter((s): s is number => typeof s === 'number' && Number.isFinite(s))
    .sort((a, b) => a - b);
  const median = scores.length >= 4 ? scores[Math.floor(scores.length / 2)] : null;
  const threshold = median !== null ? Math.max(22, Math.min(90, Math.round(median * 0.42))) : 38;

  const blurFlags = new Map<string, BlurFlag>();
  for (const p of photos) {
    if (typeof p.sharpness !== 'number' || !Number.isFinite(p.sharpness)) continue;
    if (p.sharpness < threshold) {
      blurFlags.set(p.id, {
        photoId: p.id,
        sharpness: Math.round(p.sharpness),
        reason: `Low edge sharpness (${Math.round(p.sharpness)} vs threshold ${threshold}) — could be motion blur, missed focus, or intentionally soft light. Suggestion only.`,
      });
    }
  }

  return { groups, groupByPhotoId, blurFlags, duplicatePhotoIds };
}
