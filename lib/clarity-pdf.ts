'use client';

import type { SourcePage } from './clarity-engine';
import {
  CLARITY_MAX_CHARS,
  CLARITY_MAX_PDF_BYTES,
  CLARITY_MAX_PDF_PAGES,
} from './clarity-export';

export type PdfExtractErrorCode =
  | 'OVERSIZED'
  | 'TOO_MANY_PAGES'
  | 'TEXT_TOO_LARGE'
  | 'SCANNED_PDF'
  | 'PASSWORD_PROTECTED'
  | 'CORRUPT_PDF';

export class ClarityPdfError extends Error {
  code: PdfExtractErrorCode;
  constructor(code: PdfExtractErrorCode, message: string) {
    super(message);
    this.name = 'ClarityPdfError';
    this.code = code;
  }
}

export type ExtractedPdf = {
  pageCount: number;
  pages: SourcePage[];
  body: string;
};

/** Extract text page-by-page completely inside the browser using local PDF.js worker. */
export async function extractPdfPages(
  file: File,
  onProgress?: (page: number, total: number) => void
): Promise<ExtractedPdf> {
  if (file.size > CLARITY_MAX_PDF_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    throw new ClarityPdfError(
      'OVERSIZED',
      `"${file.name}" is ${mb} MB, which exceeds the 10 MB PDF limit.`
    );
  }

  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    throw new ClarityPdfError('CORRUPT_PDF', `Could not read "${file.name}".`);
  }

  const head = new Uint8Array(buffer, 0, Math.min(5, buffer.byteLength));
  const signature = String.fromCharCode(...head);
  if (!signature.startsWith('%PDF-')) {
    throw new ClarityPdfError(
      'CORRUPT_PDF',
      `"${file.name}" does not appear to be a valid PDF file.`
    );
  }

  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  let task: ReturnType<typeof pdfjs.getDocument>;
  let doc: Awaited<ReturnType<typeof pdfjs.getDocument>['promise']>;
  try {
    task = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
    });
    doc = await task.promise;
  } catch (err) {
    const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: string }).name) : '';
    const msg = err instanceof Error ? err.message : '';
    if (name === 'PasswordException' || /password/i.test(msg)) {
      throw new ClarityPdfError(
        'PASSWORD_PROTECTED',
        `"${file.name}" is password-protected. Remove the password before importing.`
      );
    }
    throw new ClarityPdfError(
      'CORRUPT_PDF',
      `"${file.name}" could not be parsed as a PDF. The file may be corrupted.`
    );
  }

  try {
    if (doc.numPages > CLARITY_MAX_PDF_PAGES) {
      throw new ClarityPdfError(
        'TOO_MANY_PAGES',
        `"${file.name}" has ${doc.numPages} pages, which exceeds the ${CLARITY_MAX_PDF_PAGES}-page browser limit.`
      );
    }

    const pages: SourcePage[] = [];
    let totalChars = 0;

    for (let pageNum = 1; pageNum <= doc.numPages; pageNum += 1) {
      onProgress?.(pageNum, doc.numPages);
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      let text = '';
      for (const item of content.items) {
        if (!('str' in item)) continue;
        const chunk = item.str;
        if (!chunk) continue;
        text += chunk;
        if (item.hasEOL) {
          text += '\n';
        } else if (!/\s$/.test(chunk)) {
          text += ' ';
        }
      }
      const cleaned = text
        .replace(/[ \t]+\n/g, '\n')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      pages.push({ page: pageNum, text: cleaned });
      totalChars += cleaned.length;
    }

    const nonWhitespaceChars = pages.reduce((sum, p) => sum + p.text.replace(/\s+/g, '').length, 0);
    if (nonWhitespaceChars < 30) {
      throw new ClarityPdfError(
        'SCANNED_PDF',
        `"${file.name}" appears to be a scanned or image-only PDF with no selectable text. OCR is not supported — use a text-based PDF or paste the text manually.`
      );
    }

    const body = pages
      .filter((p) => p.text.length > 0)
      .map((p) => p.text)
      .join('\n\n')
      .trim();

    if (body.length > CLARITY_MAX_CHARS || totalChars > CLARITY_MAX_CHARS) {
      throw new ClarityPdfError(
        'TEXT_TOO_LARGE',
        `"${file.name}" contains ${body.length.toLocaleString()} characters of text, which exceeds the ${CLARITY_MAX_CHARS.toLocaleString()}-character per-source limit. Split the PDF into smaller sections.`
      );
    }

    return {
      pageCount: doc.numPages,
      pages,
      body,
    };
  } finally {
    await task.destroy().catch(() => {});
  }
}
