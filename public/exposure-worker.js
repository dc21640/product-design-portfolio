/* Exposure Web Worker — runs 100% locally in the browser.
 * Extracts real JPEG EXIF metadata, creates 400px JPEG thumbnails,
 * computes a 64-bit dHash for near-duplicate grouping, and computes
 * Laplacian variance sharpness for blur-suggestion flags.
 */

function readAscii(view, start, length) {
  let out = '';
  for (let i = 0; i < length && start + i < view.byteLength; i += 1) {
    const code = view.getUint8(start + i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out.trim();
}

function readRational(view, offset, littleEndian) {
  if (offset + 8 > view.byteLength) return null;
  const num = view.getUint32(offset, littleEndian);
  const den = view.getUint32(offset + 4, littleEndian);
  if (!den) return null;
  return { num, den, value: num / den };
}

function formatShutter(r) {
  if (!r || !r.value) return undefined;
  if (r.value >= 1) return `${Math.round(r.value * 10) / 10}s`;
  const denom = Math.round(1 / r.value);
  return denom > 0 ? `1/${denom}s` : `${r.value.toFixed(3)}s`;
}

function parseExifFromBuffer(buffer) {
  try {
    const view = new DataView(buffer);
    if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) return undefined;
    let offset = 2;
    let app1Start = -1;
    let app1Len = 0;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset, false);
      if (marker === 0xffda || marker === 0xffd9) break;
      const segLen = view.getUint16(offset + 2, false);
      if (segLen < 2) break;
      if (marker === 0xffe1) {
        if (readAscii(view, offset + 4, 4) === 'Exif') {
          app1Start = offset + 10;
          app1Len = segLen - 8;
          break;
        }
      }
      offset += 2 + segLen;
    }
    if (app1Start < 0 || app1Start + 8 > view.byteLength) return undefined;
    const tiffEnd = Math.min(view.byteLength, app1Start + app1Len);
    const endianMark = view.getUint16(app1Start, false);
    const le = endianMark === 0x4949;
    if (!le && endianMark !== 0x4d4d) return undefined;
    if (view.getUint16(app1Start + 2, le) !== 0x002a) return undefined;
    const ifd0Offset = view.getUint32(app1Start + 4, le);

    const exif = {};
    let exifIfdOffset = 0;
    let make = '';
    let model = '';

    const scanIfd = (relOffset, isExifSub) => {
      const base = app1Start + relOffset;
      if (base + 2 > tiffEnd) return;
      const count = view.getUint16(base, le);
      for (let i = 0; i < count; i += 1) {
        const entry = base + 2 + i * 12;
        if (entry + 12 > tiffEnd) break;
        const tag = view.getUint16(entry, le);
        const type = view.getUint16(entry + 2, le);
        const numValues = view.getUint32(entry + 4, le);
        const valueOff = entry + 8;

        const getStr = () => {
          const ptr = numValues <= 4 ? valueOff : app1Start + view.getUint32(valueOff, le);
          if (ptr + numValues > view.byteLength) return '';
          return readAscii(view, ptr, numValues);
        };
        const getRat = () => {
          const ptr = app1Start + view.getUint32(valueOff, le);
          return readRational(view, ptr, le);
        };
        const getShort = () => (type === 3 ? view.getUint16(valueOff, le) : view.getUint32(valueOff, le));

        if (!isExifSub) {
          if (tag === 0x010f) make = getStr();
          else if (tag === 0x0110) model = getStr();
          else if (tag === 0x0132 && !exif.captureTime) exif.captureTime = getStr();
          else if (tag === 0x8769) exifIfdOffset = view.getUint32(valueOff, le);
        } else {
          if (tag === 0x9003 || (tag === 0x9004 && !exif.captureTime)) {
            const rawDt = getStr();
            if (rawDt) {
              exif.captureTime = rawDt;
              const m = rawDt.match(/^(\d{4}):(\d{2}):(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/);
              if (m) {
                const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
                if (Number.isFinite(ms)) exif.captureMs = ms;
              }
            }
          } else if (tag === 0x829a) {
            const r = getRat();
            const fmt = formatShutter(r);
            if (fmt) exif.shutter = fmt;
          } else if (tag === 0x829d) {
            const r = getRat();
            if (r && r.value > 0) exif.aperture = `f/${Math.round(r.value * 10) / 10}`;
          } else if (tag === 0x8827) {
            const iso = getShort();
            if (iso > 0 && iso < 1000000) exif.iso = iso;
          } else if (tag === 0x920a) {
            const r = getRat();
            if (r && r.value > 0) exif.focalLength = `${Math.round(r.value)}mm`;
          } else if (tag === 0xa434) {
            const lens = getStr();
            if (lens) exif.lens = lens;
          }
        }
      }
    };

    scanIfd(ifd0Offset, false);
    if (exifIfdOffset > 0) scanIfd(exifIfdOffset, true);
    if (make || model) {
      exif.camera = model.startsWith(make) ? model : [make, model].filter(Boolean).join(' ');
    }
    return Object.keys(exif).length ? exif : undefined;
  } catch {
    return undefined;
  }
}

function computeDHash(bitmap) {
  const w = 9;
  const h = 8;
  const c = new OffscreenCanvas(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const gray = [];
  for (let i = 0; i < data.length; i += 4) {
    gray.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
  }
  let bits = '';
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      bits += gray[y * w + x] > gray[y * w + x + 1] ? '1' : '0';
    }
  }
  let hex = '';
  for (let i = 0; i < 64; i += 4) {
    hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  }
  return hex;
}

function computeSharpness(bitmap) {
  const maxSide = 160;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(16, Math.round(bitmap.width * scale));
  const h = Math.max(16, Math.round(bitmap.height * scale));
  const c = new OffscreenCanvas(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const idx = y * w + x;
      const lap =
        gray[idx - w] + gray[idx + w] + gray[idx - 1] + gray[idx + 1] - 4 * gray[idx];
      sum += lap;
      sumSq += lap * lap;
      count += 1;
    }
  }
  if (!count) return 0;
  const mean = sum / count;
  return Math.max(0, sumSq / count - mean * mean);
}

self.onmessage = async (event) => {
  const { id, file } = event.data;
  try {
    let exif;
    if (file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) {
      const headerSlice = file.slice(0, Math.min(file.size, 131072));
      exif = parseExifFromBuffer(await headerSlice.arrayBuffer());
    }
    const bitmap = await createImageBitmap(file);
    const width = bitmap.width;
    const height = bitmap.height;

    let thumbBlob = null;
    let dhash;
    let sharpness;

    if (typeof OffscreenCanvas !== 'undefined') {
      const maxThumb = 400;
      const scale = Math.min(1, maxThumb / Math.max(width, height));
      const tw = Math.max(1, Math.round(width * scale));
      const th = Math.max(1, Math.round(height * scale));
      const canvas = new OffscreenCanvas(tw, th);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0, tw, th);
      thumbBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.78 });
      dhash = computeDHash(bitmap);
      sharpness = computeSharpness(bitmap);
    }

    bitmap.close();
    self.postMessage({ id, ok: true, width, height, exif, thumbBlob, dhash, sharpness });
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err && err.message ? String(err.message) : 'Decode failed',
    });
  }
};
