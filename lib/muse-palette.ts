export type PaletteSwatch = {
  hex: string;
  rgb: [number, number, number];
  count: number;
};

function toHex(v: number): string {
  return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0').toUpperCase();
}

function colorDist(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

/** Extract up to 6 distinct dominant hex colors from an array of local/same-origin image URLs.
 *  Runs 100% client-side with quantized buckets and deduplication.
 */
export async function extractPaletteFromSources(sources: string[], maxColors = 6): Promise<PaletteSwatch[]> {
  const uniqueSources = [...new Set(sources.filter((s) => s && !s.startsWith('idb:')))].slice(0, 16);
  if (!uniqueSources.length) return [];

  const canvas = document.createElement('canvas');
  const size = 28;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  const buckets = new Map<string, { r: number; g: number; b: number; count: number; weight: number }>();

  for (const src of uniqueSources) {
    try {
      const img = await loadImg(src);
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      const { data } = ctx.getImageData(0, 0, size, size);
      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a < 180) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        // Quantize to 24-step buckets so similar shades group cleanly
        const qr = Math.round(r / 24) * 24;
        const qg = Math.round(g / 24) * 24;
        const qb = Math.round(b / 24) * 24;
        const key = `${qr},${qg},${qb}`;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        // Favor expressive mid-tones slightly over pure black/white backgrounds
        const weight = (lum < 0.08 || lum > 0.94 ? 0.35 : 1) * (1 + sat * 0.9);
        const existing = buckets.get(key);
        if (existing) {
          existing.r += r;
          existing.g += g;
          existing.b += b;
          existing.count += 1;
          existing.weight += weight;
        } else {
          buckets.set(key, { r, g, b, count: 1, weight });
        }
      }
    } catch {
      // Skip unreadable images without breaking palette extraction.
    }
  }

  const ranked = [...buckets.values()]
    .map((b) => ({
      rgb: [Math.round(b.r / b.count), Math.round(b.g / b.count), Math.round(b.b / b.count)] as [number, number, number],
      count: b.count,
      weight: b.weight,
    }))
    .sort((a, b) => b.weight - a.weight);

  const chosen: PaletteSwatch[] = [];
  for (const minDist of [58, 40, 26]) {
    for (const candidate of ranked) {
      if (chosen.length >= maxColors) break;
      if (chosen.some((c) => colorDist(c.rgb, candidate.rgb) < minDist)) continue;
      const [r, g, b] = candidate.rgb;
      chosen.push({
        hex: `#${toHex(r)}${toHex(g)}${toHex(b)}`,
        rgb: [r, g, b],
        count: candidate.count,
      });
    }
    if (chosen.length >= maxColors) break;
  }

  return chosen;
}
