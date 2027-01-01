import type { Evidence, ResearchSource, SourceComparison, SourcePage } from './clarity-engine';

export const CLARITY_MAX_SOURCES = 12;
export const CLARITY_MAX_CHARS = 120000;
export const CLARITY_MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
export const CLARITY_MAX_TEXT_BYTES = 2 * 1024 * 1024; // 2 MB
export const CLARITY_MAX_PDF_PAGES = 200;
export const CLARITY_BACKUP_VERSION = 1;

export type ClarityResult = {
  mode: 'ai' | 'evidence';
  answer: string;
  evidence: Evidence[];
  note: string;
  warning?: string;
  comparison?: SourceComparison;
  sourceRevisions?: Record<string, number>;
};

export type SavedResearch = {
  id: string;
  title?: string;
  question: string;
  answer: string;
  mode: 'ai' | 'evidence' | string;
  date: string;
  savedAt?: string;
  result?: ClarityResult;
  sourceIds?: string[];
  sourceRevisions?: Record<string, number>;
};

export type ClarityBackup = {
  app: 'clarity-ai';
  version: number;
  exportedAt: string;
  sources: ResearchSource[];
  saved: SavedResearch[];
};

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function formatLength(text: string): string {
  const words = countWords(text);
  const chars = text.length;
  return `${words.toLocaleString()} ${words === 1 ? 'word' : 'words'} · ${chars.toLocaleString()} chars`;
}

export function makeClarityId(prefix = 'S'): string {
  return `${prefix}${Math.random().toString(36).slice(2, 9).toUpperCase()}`;
}

export function sanitizeSources(raw: unknown): ResearchSource[] | null {
  if (!Array.isArray(raw)) return null;
  const out: ResearchSource[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const d = item as Record<string, unknown>;
    if (typeof d.id !== 'string' || typeof d.title !== 'string' || typeof d.body !== 'string') continue;
    const id = d.id.trim().slice(0, 24);
    const title = d.title.trim().slice(0, 120);
    const body = d.body.trim();
    if (!id || !title || body.length < 30 || body.length > CLARITY_MAX_CHARS || seen.has(id)) continue;
    seen.add(id);
    const rawPages = Array.isArray(d.pages)
      ? d.pages
          .filter(
            (p): p is SourcePage =>
              !!p &&
              typeof p === 'object' &&
              typeof (p as SourcePage).page === 'number' &&
              Number.isInteger((p as SourcePage).page) &&
              (p as SourcePage).page >= 1 &&
              typeof (p as SourcePage).text === 'string'
          )
          .slice(0, CLARITY_MAX_PDF_PAGES)
          .map((p) => ({ page: p.page, text: p.text }))
      : undefined;
    out.push({
      id,
      title,
      body,
      kind:
        d.kind === 'sample' || d.kind === 'file' || d.kind === 'text' || d.kind === 'pdf'
          ? d.kind
          : undefined,
      fileName: typeof d.fileName === 'string' ? d.fileName.slice(0, 120) : undefined,
      importedAt: typeof d.importedAt === 'string' ? d.importedAt : undefined,
      included: typeof d.included === 'boolean' ? d.included : true,
      revision: typeof d.revision === 'number' && Number.isFinite(d.revision) ? d.revision : 1,
      pages: rawPages && rawPages.length > 0 ? rawPages : undefined,
      pageCount:
        typeof d.pageCount === 'number' && Number.isInteger(d.pageCount) && d.pageCount >= 1
          ? d.pageCount
          : rawPages?.length,
    });
    if (out.length >= CLARITY_MAX_SOURCES) break;
  }
  return out;
}

export function sanitizeSaved(raw: unknown): SavedResearch[] | null {
  if (!Array.isArray(raw)) return null;
  const out: SavedResearch[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Record<string, unknown>;
    if (typeof s.id !== 'string' || typeof s.question !== 'string' || typeof s.answer !== 'string') continue;
    const result =
      s.result &&
      typeof s.result === 'object' &&
      ((s.result as ClarityResult).mode === 'ai' || (s.result as ClarityResult).mode === 'evidence') &&
      typeof (s.result as ClarityResult).answer === 'string' &&
      Array.isArray((s.result as ClarityResult).evidence)
        ? (s.result as ClarityResult)
        : undefined;
    out.push({
      id: s.id,
      title: typeof s.title === 'string' && s.title.trim() ? s.title.trim().slice(0, 120) : undefined,
      question: s.question,
      answer: s.answer,
      mode: typeof s.mode === 'string' ? s.mode : 'evidence',
      date: typeof s.date === 'string' ? s.date : new Date().toLocaleDateString(),
      savedAt: typeof s.savedAt === 'string' ? s.savedAt : undefined,
      result,
      sourceIds: Array.isArray(s.sourceIds)
        ? s.sourceIds.filter((id): id is string => typeof id === 'string')
        : result
          ? [...new Set(result.evidence.map((e) => e.sourceId))]
          : undefined,
      sourceRevisions:
        s.sourceRevisions && typeof s.sourceRevisions === 'object'
          ? (s.sourceRevisions as Record<string, number>)
          : result?.sourceRevisions,
    });
    if (out.length >= 40) break;
  }
  return out;
}

export function getStaleSourceIds(item: SavedResearch, sources: ResearchSource[]): string[] {
  const referenced = item.sourceIds || (item.result ? [...new Set(item.result.evidence.map((e) => e.sourceId))] : []);
  const byId = new Map(sources.map((s) => [s.id, s]));
  const stale: string[] = [];
  for (const id of referenced) {
    const src = byId.get(id);
    if (!src) {
      stale.push(id);
      continue;
    }
    const savedRev = item.sourceRevisions?.[id];
    if (savedRev !== undefined && (src.revision ?? 1) !== savedRev) {
      stale.push(id);
    }
  }
  return stale;
}

function escapeBlockquote(text: string): string {
  return text
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');
}

export function buildFindingMarkdown(item: SavedResearch, currentSources: ResearchSource[]): string {
  const heading = item.title || item.question;
  const staleIds = getStaleSourceIds(item, currentSources);
  const modeLabel =
    item.mode === 'ai'
      ? 'AI synthesis (generated from retrieved excerpts; verify claims against source text)'
      : 'Evidence search only — no AI model was used for this response.';
  const lines: string[] = [
    `# ${heading}`,
    '',
    `- **Question:** ${item.question}`,
    `- **Date:** ${item.date}`,
    `- **Mode:** ${modeLabel}`,
  ];
  if (staleIds.length) {
    lines.push(
      `- **Source status:** Reference(s) ${staleIds.map((id) => `[${id}]`).join(', ')} were removed or edited after this finding was saved. Quoted excerpts below are preserved from retrieval.`
    );
  }
  lines.push('', '## Response', '', item.answer);
  const evidence = item.result?.evidence || [];
  if (evidence.length) {
    lines.push('', '## Supporting Evidence', '');
    evidence.forEach((ev) => {
      const staleNote = staleIds.includes(ev.sourceId) ? ' *(source changed or removed)*' : '';
      const pageNote = typeof ev.page === 'number' && ev.page >= 1 ? ` (p. ${ev.page})` : '';
      const matchedSource = currentSources.find((s) => s.id === ev.sourceId);
      const sampleNote = matchedSource?.kind === 'sample' ? ' *(fictional sample)*' : '';
      lines.push(`### [${ev.sourceId}] ${ev.title}${pageNote}${sampleNote}${staleNote}`, '', escapeBlockquote(ev.quote), '');
    });
  }
  const comparison = item.result?.comparison;
  if (comparison) {
    lines.push('## Source Comparison Summary', '');
    if (comparison.sharedTerms.length) {
      lines.push(`- **Shared terms across matched sources:** ${comparison.sharedTerms.join(', ')}`);
    }
    if (comparison.missingSources.length) {
      lines.push(`- **Sources with no direct match:** ${comparison.missingSources.join(', ')}`);
    }
    lines.push('');
  }
  lines.push(
    '---',
    '*Exported from Clarity AI (local browser workspace). Quotations are preserved verbatim from supplied sources; this export is not an academically formatted bibliography.*'
  );
  return lines.join('\n');
}

export function buildAllSavedMarkdown(items: SavedResearch[], currentSources: ResearchSource[]): string {
  const header = [
    '# Clarity AI — Saved Research Export',
    '',
    `Exported: ${new Date().toISOString().slice(0, 10)} · ${items.length} ${items.length === 1 ? 'finding' : 'findings'}`,
    '',
    '---',
    '',
  ].join('\n');
  return header + items.map((item) => buildFindingMarkdown(item, currentSources)).join('\n\n---\n\n');
}

export function buildBackupJson(sources: ResearchSource[], saved: SavedResearch[]): string {
  const payload: ClarityBackup = {
    app: 'clarity-ai',
    version: CLARITY_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    sources,
    saved,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(text: string): { sources: ResearchSource[]; saved: SavedResearch[] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup file must contain a JSON object.');
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'clarity-ai' || typeof obj.version !== 'number') {
    throw new Error('This JSON file is not a Clarity AI backup.');
  }
  const sources = sanitizeSources(obj.sources);
  const saved = sanitizeSaved(obj.saved);
  if (!sources || !saved) {
    throw new Error('Backup file is missing valid sources or saved findings arrays.');
  }
  return { sources, saved };
}

export function slugifyFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'clarity-research'
  );
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
