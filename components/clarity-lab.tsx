'use client';

import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { compareSources, type Evidence, type ResearchSource } from '@/lib/clarity-engine';
import {
  buildAllSavedMarkdown,
  buildBackupJson,
  buildFindingMarkdown,
  CLARITY_MAX_CHARS,
  CLARITY_MAX_PDF_BYTES,
  CLARITY_MAX_SOURCES,
  CLARITY_MAX_TEXT_BYTES,
  downloadTextFile,
  formatLength,
  getStaleSourceIds,
  makeClarityId,
  parseBackupJson,
  sanitizeSaved,
  sanitizeSources,
  slugifyFilename,
  type ClarityResult,
  type SavedResearch,
} from '@/lib/clarity-export';
import { ClarityPdfError, extractPdfPages } from '@/lib/clarity-pdf';
import {
  deleteDocPayload,
  hydrateDocsFromVault,
  isQuotaError,
  saveDocPayload,
} from '@/lib/clarity-storage';
import { exampleQuestions, exampleSources } from '@/lib/clarity-samples';
import { CitationInspector } from '@/components/clarity-citation-inspector';
import { findPassageRange } from '@/lib/clarity-passages';

const STORAGE_SOURCES = 'clarity-sources-v1';
const STORAGE_SAVED = 'clarity-saved-v1';
const EVIDENCE_NOTICE = 'Evidence search only — no AI model was used for this response.';

type SessionEntry = {
  id: string;
  question: string;
  result: ClarityResult;
  timestamp: string;
};

function withDefaults(sources: ResearchSource[]): ResearchSource[] {
  return sources.map((s) => ({
    ...s,
    included: s.included ?? true,
    revision: s.revision ?? 1,
    kind: s.kind ?? (exampleSources.some((ex) => ex.id === s.id && ex.body === s.body) ? 'sample' : 'text'),
  }));
}

export function ClarityLab() {
  const [synthesisAvailable, setSynthesisAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    fetch('/api/clarity')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (active) setSynthesisAvailable(data?.synthesisAvailable === true);
      })
      .catch(() => {
        if (active) setSynthesisAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const [docs, setDocs] = useState<ResearchSource[]>(() => withDefaults(exampleSources));
  const [question, setQuestion] = useState('What made verification difficult?');
  const [answer, setAnswer] = useState<ClarityResult | null>(null);
  const [activeSource, setActiveSource] = useState('S1');
  const [activeEvidenceIndex, setActiveEvidenceIndex] = useState(0);
  const [inspectionIndex, setInspectionIndex] = useState<number | null>(null);
  const [inspectionRequest, setInspectionRequest] = useState(0);
  const citationTriggerRef = useRef<HTMLButtonElement | null>(null);
  const inspectorId = useId();
  const [saved, setSaved] = useState<SavedResearch[]>([]);
  const [savedSearch, setSavedSearch] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [sessionHistory, setSessionHistory] = useState<SessionEntry[]>([]);
  const [view, setView] = useState<'ask' | 'sources' | 'saved'>('ask');
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [sidebar, setSidebar] = useState(false);
  const [answeredQuestion, setAnsweredQuestion] = useState('');
  const [notice, setNotice] = useState('');
  const [saveState, setSaveState] = useState<'saved' | 'error'>('saved');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [sourcesChangedSinceResult, setSourcesChangedSinceResult] = useState(false);

  const questionRef = useRef<HTMLTextAreaElement>(null);
  const libraryButtonRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const sourcePanelRef = useRef<HTMLElement>(null);
  const sourceInputId = useId();
  const backupInputId = useId();
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchError, setSearchError] = useState('');
  const [loadingMode, setLoadingMode] = useState<'evidence' | 'ai'>('evidence');
  const [importProgress, setImportProgress] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [confirmingAiSend, setConfirmingAiSend] = useState(false);
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const requestRef = useRef<AbortController | null>(null);
  const retryRef = useRef<{ question: string; mode: 'evidence' | 'ai' } | null>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  function toLocalStorageMeta(list: ResearchSource[]): ResearchSource[] {
    return list.map((doc) => {
      if (doc.kind === 'pdf' && doc.pages && doc.pages.length > 0) {
        // Keep full PDF page arrays in IndexedDB; store compact text stub in localStorage so quota isn't exhausted.
        const stub = doc.body.length > 600 ? doc.body.slice(0, 600) : doc.body;
        return { ...doc, body: stub, pages: undefined, pageCount: doc.pageCount ?? doc.pages.length };
      }
      return doc;
    });
  }

  function persistDocs(next: ResearchSource[]): boolean {
    try {
      localStorage.setItem(STORAGE_SOURCES, JSON.stringify(toLocalStorageMeta(next)));
      setSaveState('saved');
      return true;
    } catch (err) {
      setSaveState('error');
      setError(
        isQuotaError(err)
          ? 'Browser storage is full. Remove a large source or export your research as Markdown/JSON.'
          : 'Browser storage is unavailable. Changes may not persist after refresh.'
      );
      return false;
    }
  }

  function persistSaved(next: SavedResearch[]): boolean {
    try {
      localStorage.setItem(STORAGE_SAVED, JSON.stringify(next));
      setSaveState('saved');
      return true;
    } catch {
      setSaveState('error');
      setError('Unable to save research locally. Free browser storage space or export Markdown.');
      return false;
    }
  }

  function updateDocs(updater: (prev: ResearchSource[]) => ResearchSource[]) {
    setDocs((prev) => {
      const next = updater(prev);
      persistDocs(next);
      return next;
    });
  }

  function updateSaved(updater: (prev: SavedResearch[]) => SavedResearch[]) {
    setSaved((prev) => {
      const next = updater(prev);
      persistSaved(next);
      return next;
    });
  }

  // Hydrate persisted state safely on mount (preserving existing localStorage notes & saved data + hydrating PDF pages from IndexedDB).
  useEffect(() => {
    let active = true;
    try {
      const storedDocs = localStorage.getItem(STORAGE_SOURCES);
      if (storedDocs) {
        const parsed = sanitizeSources(JSON.parse(storedDocs));
        if (parsed) {
          const initial = withDefaults(parsed);
          setDocs(initial);
          void hydrateDocsFromVault(initial).then((hydrated) => {
            if (active) setDocs(hydrated);
          });
        }
      }
      const storedSaved = localStorage.getItem(STORAGE_SAVED);
      if (storedSaved) {
        const parsed = sanitizeSaved(JSON.parse(storedSaved));
        if (parsed) setSaved(parsed);
      }
    } catch {
      // Keep starter examples if storage is corrupt or unavailable.
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (answer) resultRef.current?.focus();
  }, [answer]);

  useEffect(() => {
    if (sidebar) {
      sourcePanelRef.current?.focus();
      if (window.innerWidth <= 768) {
        sourcePanelRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    }
  }, [sidebar]);

  function closeLibrary() {
    setSidebar(false);
    requestAnimationFrame(() => libraryButtonRef.current?.focus());
  }

  const includedDocs = useMemo(() => docs.filter((d) => d.included !== false), [docs]);

  useEffect(() => {
    if (includedDocs.length >= 2) {
      if (!includedDocs.some((d) => d.id === compareA)) setCompareA(includedDocs[0].id);
      if (!includedDocs.some((d) => d.id === compareB) || compareB === compareA) {
        const nextB = includedDocs.find((d) => d.id !== (compareA || includedDocs[0].id))?.id || includedDocs[1].id;
        setCompareB(nextB);
      }
    }
  }, [includedDocs, compareA, compareB]);
  const current = docs.find((d) => d.id === activeSource) || docs[0];
  const isExample = (doc: ResearchSource) =>
    exampleSources.some((sample) => sample.id === doc.id && sample.body === doc.body);

  const selectedEvidence =
    answer?.evidence[activeEvidenceIndex]?.sourceId === activeSource
      ? answer?.evidence[activeEvidenceIndex]
      : answer?.evidence.find((e) => e.sourceId === activeSource);

  const inspectedEvidence = inspectionIndex !== null ? answer?.evidence[inspectionIndex] : undefined;
  const inspectedSource = docs.find((doc) => doc.id === inspectedEvidence?.sourceId);
  const inspectedFictional = inspectedSource
    ? isExample(inspectedSource)
    : !!inspectedEvidence &&
      exampleSources.some(
        (sample) =>
          sample.id === inspectedEvidence.sourceId &&
          sample.title === inspectedEvidence.title &&
          findPassageRange(sample.body, inspectedEvidence.quote)
      );
  const inspectedStale =
    !!inspectedEvidence &&
    !!inspectedSource &&
    answer?.sourceRevisions?.[inspectedEvidence.sourceId] !== undefined &&
    (inspectedSource.revision ?? 1) !== answer.sourceRevisions[inspectedEvidence.sourceId];

  const suggested = exampleQuestions.filter((item) =>
    includedDocs.some((doc) => doc.id === item.sourceId && isExample(doc))
  );
  const noResults = answer?.mode === 'evidence' && !answer.comparison && !answer.evidence.length;
  const shown = docs.filter((d) => `${d.title} ${d.body}`.toLowerCase().includes(search.toLowerCase()));
  const filteredSaved = saved.filter((s) =>
    `${s.title || ''} ${s.question} ${s.answer}`.toLowerCase().includes(savedSearch.toLowerCase())
  );
  const savedAnswer = !!answer && saved.some((s) => s.question === answeredQuestion && s.answer === answer.answer);

  // Verifiable evidence summary counts (no fabricated confidence scores).
  const distinctSourceCount = useMemo(
    () => (answer ? new Set(answer.evidence.map((e) => e.sourceId)).size : 0),
    [answer]
  );
  const unmatchedIncludedCount = useMemo(() => {
    if (!answer) return 0;
    const hitIds = new Set(answer.evidence.map((e) => e.sourceId));
    return includedDocs.filter((d) => !hitIds.has(d.id)).length;
  }, [answer, includedDocs]);

  function snapshotRevisions(list: ResearchSource[]): Record<string, number> {
    const map: Record<string, number> = {};
    for (const s of list) map[s.id] = s.revision ?? 1;
    return map;
  }

  function addSource() {
    setError('');
    if (docs.length >= CLARITY_MAX_SOURCES) {
      return setError(`You can keep up to ${CLARITY_MAX_SOURCES} sources. Remove one to add another.`);
    }
    const title = draftTitle.trim().slice(0, 120);
    const body = draftBody.trim();
    if (!title || body.length < 30 || body.length > CLARITY_MAX_CHARS) {
      return setError(`Add a title and 30–${CLARITY_MAX_CHARS.toLocaleString()} characters of text.`);
    }
    const id = makeClarityId('S');
    const newDoc: ResearchSource = {
      id,
      title,
      body,
      kind: 'text',
      importedAt: new Date().toISOString().slice(0, 10),
      included: true,
      revision: 1,
    };
    updateDocs((prev) => [...prev, newDoc]);
    setActiveSource(id);
    setDraftTitle('');
    setDraftBody('');
    setAdding(false);
    setNotice(`Added "${title}" to your research scope. Ask a question to search it.`);
    if (answer) setSourcesChangedSinceResult(true);
  }

  function startEditSource(doc: ResearchSource) {
    setEditingId(doc.id);
    setEditTitle(doc.title);
    setEditBody(doc.body);
    setError('');
  }

  function saveEditSource() {
    if (!editingId) return;
    const title = editTitle.trim().slice(0, 120);
    const body = editBody.trim();
    if (!title || body.length < 30 || body.length > CLARITY_MAX_CHARS) {
      return setError(`Edited source needs a title and 30–${CLARITY_MAX_CHARS.toLocaleString()} characters.`);
    }
    updateDocs((prev) =>
      prev.map((d) =>
        d.id === editingId
          ? {
              ...d,
              title,
              body,
              pages: undefined,
              pageCount: undefined,
              kind: d.kind === 'pdf' ? 'text' : d.kind,
              revision: (d.revision ?? 1) + 1,
            }
          : d
      )
    );
    void deleteDocPayload(editingId);
    if (answer?.evidence.some((e) => e.sourceId === editingId)) {
      setSourcesChangedSinceResult(true);
    }
    setEditingId(null);
    setError('');
    setNotice(`Updated "${title}". Re-run your search to refresh citations.`);
  }

  function toggleSourceIncluded(id: string) {
    updateDocs((prev) =>
      prev.map((d) => (d.id === id ? { ...d, included: d.included === false ? true : false } : d))
    );
    if (answer) setSourcesChangedSinceResult(true);
  }

  async function processIncomingFiles(files: File[]) {
    setError('');
    setImportProgress('');
    if (!files.length) return;
    if (files.length + docs.length > CLARITY_MAX_SOURCES) {
      setError(`The maximum is ${CLARITY_MAX_SOURCES} sources. Remove some or choose fewer files.`);
      return;
    }
    const newDocs: ResearchSource[] = [];
    const problems: string[] = [];
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const lower = file.name.toLowerCase();
      const isPdf = lower.endsWith('.pdf') || file.type === 'application/pdf';
      const isText = /\.(txt|md|csv|json)$/i.test(lower);

      if (!isPdf && !isText) {
        problems.push(
          `"${file.name}" is unsupported. Upload PDF (text-based), TXT, MD, CSV, or JSON files.`
        );
        continue;
      }

      if (isPdf) {
        if (file.size > CLARITY_MAX_PDF_BYTES) {
          const mb = (file.size / (1024 * 1024)).toFixed(1);
          problems.push(`"${file.name}" is ${mb} MB, which exceeds the 10 MB PDF limit.`);
          continue;
        }
        try {
          setImportProgress(`Reading "${file.name}"…`);
          const extracted = await extractPdfPages(file, (page, total) => {
            setImportProgress(`Reading "${file.name}" — page ${page} of ${total}…`);
          });
          const id = makeClarityId('S');
          try {
            await saveDocPayload({
              id,
              body: extracted.body,
              pages: extracted.pages,
              pageCount: extracted.pageCount,
            });
          } catch (storageErr) {
            if (isQuotaError(storageErr)) {
              problems.push(
                `Browser storage is full — could not store "${file.name}". Remove existing sources and try again.`
              );
              setSaveState('error');
              continue;
            }
            // Non-quota IndexedDB error (e.g. private browsing): warn but keep in current session.
            setSaveState('error');
            problems.push(
              `Could not persist "${file.name}" in browser storage. It will remain available for this session only.`
            );
          }
          newDocs.push({
            id,
            title: file.name.replace(/\.pdf$/i, '').slice(0, 120) || file.name.slice(0, 120),
            fileName: file.name.slice(0, 120),
            body: extracted.body,
            pages: extracted.pages,
            pageCount: extracted.pageCount,
            kind: 'pdf',
            importedAt: new Date().toISOString().slice(0, 10),
            included: true,
            revision: 1,
          });
        } catch (err) {
          if (err instanceof ClarityPdfError) {
            problems.push(err.message);
          } else {
            problems.push(`Could not process "${file.name}". Please ensure it is a valid text-based PDF.`);
          }
        }
        continue;
      }

      if (file.size > CLARITY_MAX_TEXT_BYTES) {
        const mb = (file.size / (1024 * 1024)).toFixed(1);
        problems.push(`"${file.name}" is ${mb} MB, which exceeds the 2 MB text file limit.`);
        continue;
      }
      try {
        const body = (await file.text()).trim();
        if (body.length < 30) {
          problems.push(`"${file.name}" is too short (minimum 30 characters).`);
          continue;
        }
        if (body.length > CLARITY_MAX_CHARS) {
          problems.push(
            `"${file.name}" contains ${body.length.toLocaleString()} characters, exceeding the ${CLARITY_MAX_CHARS.toLocaleString()}-character limit.`
          );
          continue;
        }
        newDocs.push({
          id: makeClarityId('S'),
          title: file.name.slice(0, 120),
          fileName: file.name.slice(0, 120),
          body,
          kind: 'file',
          importedAt: new Date().toISOString().slice(0, 10),
          included: true,
          revision: 1,
        });
      } catch {
        problems.push(`Could not read "${file.name}".`);
      }
    }
    setImportProgress('');
    if (newDocs.length) {
      updateDocs((prev) => [...prev, ...newDocs]);
      setActiveSource(newDocs[0].id);
      const pdfCount = newDocs.filter((d) => d.kind === 'pdf').length;
      setNotice(
        pdfCount > 0
          ? `Imported ${newDocs.length} ${newDocs.length === 1 ? 'source' : 'sources'} locally in this browser (${pdfCount} PDF). Re-search to include them.`
          : `Imported ${newDocs.length} ${newDocs.length === 1 ? 'source' : 'sources'}. Re-search to include them.`
      );
      if (answer) setSourcesChangedSinceResult(true);
    }
    if (problems.length) setError(problems.join(' '));
  }

  async function importFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    await processIncomingFiles(files);
  }

  async function handleFileDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragActive(false);
    const files = Array.from(event.dataTransfer.files || []);
    await processIncomingFiles(files);
  }

  function removeSource(id: string) {
    const referencedCount = saved.filter(
      (s) => s.sourceIds?.includes(id) || s.result?.evidence.some((e) => e.sourceId === id)
    ).length;
    if (referencedCount > 0 && pendingDeleteId !== id) {
      setPendingDeleteId(id);
      return;
    }
    const target = docs.find((d) => d.id === id);
    updateDocs((prev) => prev.filter((d) => d.id !== id));
    void deleteDocPayload(id);
    setPendingDeleteId(null);
    if (activeSource === id) setActiveSource(docs.find((d) => d.id !== id)?.id || '');
    if (editingId === id) setEditingId(null);
    if (answer?.evidence.some((e) => e.sourceId === id)) setSourcesChangedSinceResult(true);
    if (inspectedEvidence?.sourceId === id) setInspectionIndex(null);
    setNotice(
      referencedCount > 0
        ? `Removed "${target?.title || id}". ${referencedCount} saved ${referencedCount === 1 ? 'finding keeps its' : 'findings keep their'} quoted excerpts and is now marked stale.`
        : `Removed "${target?.title || id}".`
    );
  }

  function pushSession(query: string, result: ClarityResult) {
    setSessionHistory((prev) =>
      [
        {
          id: makeClarityId('Q'),
          question: query,
          result,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
        ...prev.filter((h) => h.question !== query || h.result.answer !== result.answer),
      ].slice(0, 8)
    );
  }

  async function ask(event?: FormEvent, mode: 'evidence' | 'ai' = 'evidence', nextQuestion = question) {
    event?.preventDefault();
    if (loading) return;
    setView('ask');
    setSearchError('');
    setNotice('');
    retryRef.current = null;
    const query = nextQuestion.trim();
    if (query.length < 3) {
      setSearchError(query ? 'Use at least 3 characters to search your sources.' : 'Enter a question about the available sources.');
      questionRef.current?.focus();
      return;
    }
    if (!docs.length) {
      setSearchError('Add a text source or load the fictional samples before searching.');
      return;
    }
    if (!includedDocs.length) {
      setSearchError('Include at least one source in your research scope before searching.');
      return;
    }
    if (mode === 'ai' && !synthesisAvailable) return;

    setInspectionIndex(null);
    setConfirmingAiSend(false);
    setQuestion(nextQuestion);
    setLoading(true);
    setLoadingMode(mode);
    setAnswer(null);
    setSourcesChangedSinceResult(false);
    retryRef.current = { question: nextQuestion, mode };

    const controller = new AbortController();
    requestRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 20000);
    const scopeDocs = includedDocs;

    try {
      const response = await fetch('/api/clarity', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          question: query,
          sources: scopeDocs.map(({ id, title, body, pages }) => ({
            id,
            title,
            body,
            ...(pages && pages.length > 0 ? { pages } : {}),
          })),
          mode,
        }),
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        throw Error(failure?.error || 'Search is temporarily unavailable. Please try again.');
      }
      const raw: ClarityResult = await response.json();
      if (!['evidence', 'ai'].includes(raw.mode) || typeof raw.answer !== 'string' || !Array.isArray(raw.evidence)) {
        throw Error('The search response could not be read. Please try again.');
      }
      const result: ClarityResult = { ...raw, sourceRevisions: snapshotRevisions(scopeDocs) };
      setAnswer(result);
      setAnsweredQuestion(query);
      setActiveEvidenceIndex(0);
      if (result.evidence.length) setActiveSource(result.evidence[0].sourceId);
      pushSession(query, result);
    } catch (err) {
      setSearchError(
        controller.signal.aborted
          ? 'Search timed out. Your documents are still here; please try again.'
          : err instanceof Error && err.message !== 'Failed to fetch'
            ? err.message
            : 'Could not reach the search service. Check your connection and try again.'
      );
    } finally {
      clearTimeout(timeout);
      requestRef.current = null;
      setLoading(false);
    }
  }

  function runComparison(overrideIds?: [string, string]) {
    setView('ask');
    setSearchError('');
    setNotice('');
    setConfirmingAiSend(false);
    const query = question.trim();
    if (query.length < 3) {
      setSearchError('Enter a question (at least 3 characters) to compare your sources.');
      questionRef.current?.focus();
      return;
    }
    if (includedDocs.length < 2) {
      setSearchError('Include at least 2 sources to compare passages side by side.');
      return;
    }
    const idA = overrideIds?.[0] || compareA || includedDocs[0].id;
    const idB = overrideIds?.[1] || compareB || includedDocs.find((d) => d.id !== idA)?.id || includedDocs[1].id;
    const docA = includedDocs.find((d) => d.id === idA) || includedDocs[0];
    const docB = includedDocs.find((d) => d.id === idB && d.id !== docA.id) || includedDocs.find((d) => d.id !== docA.id)!;
    const pairDocs = [docA, docB];

    setCompareA(docA.id);
    setCompareB(docB.id);
    setInspectionIndex(null);
    setSourcesChangedSinceResult(false);
    const comparison = compareSources(query, pairDocs, 2);
    const flattened: Evidence[] = comparison.groups.flatMap((g) => g.passages);
    const answerSummary =
      comparison.matchedSourceCount === 0
        ? `Neither "${docA.title}" nor "${docB.title}" contains a strong match for this question. Try different keywords or choose other sources.`
        : `Side-by-side passage comparison between "${docA.title}" and "${docB.title}" (${comparison.matchedSourceCount} of 2 matched). No AI synthesis was generated — inspect the verbatim quotes below.`;
    const result: ClarityResult = {
      mode: 'evidence',
      answer: answerSummary,
      evidence: flattened,
      note: EVIDENCE_NOTICE,
      comparison,
      sourceRevisions: snapshotRevisions(pairDocs),
    };
    setAnswer(result);
    setAnsweredQuestion(query);
    setActiveEvidenceIndex(0);
    if (flattened.length) setActiveSource(flattened[0].sourceId);
    pushSession(query, result);
  }

  const loadSampleRef = useRef<() => void>(() => {});
  loadSampleRef.current = () => {
    const missing = withDefaults(exampleSources).filter((sample) => !docs.some((doc) => doc.id === sample.id));
    if (missing.length > 0 && docs.length + missing.length <= CLARITY_MAX_SOURCES) {
      updateDocs((prev) => [...prev, ...missing]);
    }
    const sampleQuestion = exampleQuestions[0].question;
    setView('ask');
    setSearchError('');
    setQuestion(sampleQuestion);
    // Run against available included docs + missing samples right away without overwriting user sources
    const nextScope = [...includedDocs, ...missing];
    if (!nextScope.length) return;
    setNotice('Loaded fictional sample notes and ran an example search — your own sources were kept.');
    void ask(undefined, 'evidence', sampleQuestion);
  };

  useEffect(() => {
    const handler = (event: Event) => {
      const slug = (event as CustomEvent<{ slug?: string }>).detail?.slug;
      if (slug === 'clarity-ai') loadSampleRef.current();
    };
    window.addEventListener('portfolio:try-sample', handler);
    return () => window.removeEventListener('portfolio:try-sample', handler);
  }, []);

  function loadSamples() {
    const missing = withDefaults(exampleSources).filter((sample) => !docs.some((doc) => doc.id === sample.id));
    if (docs.length + missing.length > CLARITY_MAX_SOURCES) {
      setError('Make room in the library before adding the fictional samples. Your existing sources have been kept.');
      return;
    }
    updateDocs((prev) => [...prev, ...missing]);
    setAnswer(null);
    setSearchError('');
    setQuestion(exampleQuestions[0].question);
    setNotice('Fictional sample documents loaded. Choose an example question to search.');
  }

  function saveCurrent() {
    if (!answer) return;
    const exists = saved.some((s) => s.question === answeredQuestion && s.answer === answer.answer);
    if (exists) {
      updateSaved((prev) => prev.filter((s) => !(s.question === answeredQuestion && s.answer === answer.answer)));
      setNotice('Removed from saved research.');
      return;
    }
    const sourceIds = [...new Set(answer.evidence.map((e) => e.sourceId))];
    const entry: SavedResearch = {
      id: makeClarityId('R'),
      question: answeredQuestion,
      answer: answer.answer,
      mode: answer.mode,
      result: answer,
      sourceIds,
      sourceRevisions: answer.sourceRevisions ?? snapshotRevisions(docs),
      date: new Date().toLocaleDateString(),
      savedAt: new Date().toISOString(),
    };
    updateSaved((prev) => [entry, ...prev].slice(0, 40));
    setNotice('Saved locally with source excerpts.');
  }

  function saveRename(id: string) {
    const nextTitle = renameDraft.trim().slice(0, 120);
    updateSaved((prev) => prev.map((s) => (s.id === id ? { ...s, title: nextTitle || undefined } : s)));
    setRenamingId(null);
    setRenameDraft('');
    setNotice('Saved finding title updated.');
  }

  function exportCurrentMarkdown() {
    if (!answer) return;
    const entry: SavedResearch = {
      id: 'export',
      question: answeredQuestion,
      answer: answer.answer,
      mode: answer.mode,
      result: answer,
      sourceIds: [...new Set(answer.evidence.map((e) => e.sourceId))],
      sourceRevisions: answer.sourceRevisions,
      date: new Date().toLocaleDateString(),
    };
    downloadTextFile(`${slugifyFilename(answeredQuestion)}.md`, buildFindingMarkdown(entry, docs));
    setNotice('Exported research finding as Markdown.');
  }

  function exportSavedMarkdown(item: SavedResearch) {
    downloadTextFile(`${slugifyFilename(item.title || item.question)}.md`, buildFindingMarkdown(item, docs));
    setNotice('Exported finding as Markdown.');
  }

  function exportAllSaved() {
    if (!saved.length) return;
    downloadTextFile('clarity-saved-research.md', buildAllSavedMarkdown(saved, docs));
    setNotice(`Exported ${saved.length} saved ${saved.length === 1 ? 'finding' : 'findings'} as Markdown.`);
  }

  function exportBackup() {
    downloadTextFile(
      'clarity-backup.json',
      buildBackupJson(docs, saved),
      'application/json;charset=utf-8'
    );
    setNotice('Downloaded Clarity AI JSON backup.');
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    setError('');
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = parseBackupJson(await file.text());
      const hydrated = withDefaults(parsed.sources);
      for (const src of hydrated) {
        if (src.kind === 'pdf' && src.pages && src.pages.length > 0) {
          await saveDocPayload({
            id: src.id,
            body: src.body,
            pages: src.pages,
            pageCount: src.pageCount ?? src.pages.length,
          }).catch(() => {});
        }
      }
      updateDocs(() => hydrated);
      updateSaved(() => parsed.saved);
      setAnswer(null);
      setInspectionIndex(null);
      setSourcesChangedSinceResult(false);
      setNotice(`Restored ${parsed.sources.length} sources and ${parsed.saved.length} saved findings.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import backup file.');
    } finally {
      event.target.value = '';
    }
  }

  function inspectSource(id: string, trigger: HTMLButtonElement, index?: number) {
    const targetIndex = index ?? answer?.evidence.findIndex((evidence) => evidence.sourceId === id) ?? -1;
    if (!answer?.evidence[targetIndex] || answer.evidence[targetIndex].sourceId !== id) return;
    citationTriggerRef.current = trigger;
    setActiveSource(id);
    setActiveEvidenceIndex(targetIndex);
    setSidebar(false);
    setInspectionIndex(targetIndex);
    setInspectionRequest((value) => value + 1);
  }

  function closeInspection() {
    setInspectionIndex(null);
    requestAnimationFrame(() => {
      const trigger = citationTriggerRef.current;
      if (trigger?.isConnected) {
        trigger.focus({ preventScroll: true });
        trigger.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      } else {
        resultRef.current?.focus();
      }
    });
  }

  async function copyAnswer() {
    if (!answer) return;
    try {
      await navigator.clipboard.writeText(
        answer.answer + '\n\n' + answer.evidence.map((e) => `[${e.sourceId}] ${e.title}\n${e.quote}`).join('\n\n')
      );
      setNotice('Answer and citations copied.');
    } catch {
      setError('Clipboard unavailable. You can select and copy the answer text.');
    }
  }

  function startNewSession() {
    setAnswer(null);
    setAnsweredQuestion('');
    setSessionHistory([]);
    setQuestion('');
    setSearchError('');
    setInspectionIndex(null);
    setSourcesChangedSinceResult(false);
    setView('ask');
    questionRef.current?.focus();
    setNotice('Started a fresh research session. Your sources and saved findings remain intact.');
  }

  function highlight(body: string, quote?: string) {
    if (!quote) return body;
    const range = findPassageRange(body, quote);
    return !range ? (
      body
    ) : (
      <>
        {body.slice(0, range.start)}
        <mark>{body.slice(range.start, range.end)}</mark>
        {body.slice(range.end)}
      </>
    );
  }

  function answerText(text: string) {
    return text.split(/(\[[A-Za-z0-9_-]+\])/g).map((part, index) => {
      const match = part.match(/^\[([A-Za-z0-9_-]+)\]$/);
      return match && answer?.evidence.some((e) => e.sourceId === match[1]) ? (
        <button
          className="cp-inline-citation"
          key={index}
          type="button"
          onClick={(event) => inspectSource(match[1], event.currentTarget)}
          aria-controls={inspectorId}
          aria-expanded={!!inspectedEvidence && inspectedEvidence.sourceId === match[1]}
          aria-label={`Inspect supporting source ${match[1]}`}
        >
          {part}
        </button>
      ) : (
        part
      );
    });
  }

  const evidenceIndexOf = (ev: Evidence) =>
    answer?.evidence.findIndex((item) => item.sourceId === ev.sourceId && item.quote === ev.quote) ?? -1;

  return (
    <div className={`clarity-product ${sidebar ? 'has-sidebar' : ''}`} aria-label="Clarity AI research workspace">
      <header className="cp-top">
        <strong>
          ✳ Clarity <span>AI</span>
        </strong>
        <span className={`cp-save-indicator cp-save-${saveState}`} aria-live="polite">
          <i aria-hidden="true" />
          {saveState === 'error' ? 'Unable to save' : 'Saved locally'}
        </span>
        <button
          ref={libraryButtonRef}
          aria-expanded={sidebar}
          onClick={() => {
            setInspectionIndex(null);
            setSidebar(!sidebar);
          }}
        >
          Research library
        </button>
        <button
          className="cp-add"
          onClick={() => {
            setInspectionIndex(null);
            setSidebar(true);
            setAdding(true);
          }}
        >
          Add Sources +
        </button>
      </header>

      <nav className="cp-workspace-nav" aria-label="Clarity workspace areas">
        <button type="button" onClick={() => setView('ask')} aria-current={view === 'ask' ? 'page' : undefined}>
          Research
        </button>
        <button
          type="button"
          onClick={() => {
            setInspectionIndex(null);
            setView('sources');
          }}
          aria-current={view === 'sources' ? 'page' : undefined}
        >
          Sources ({includedDocs.length}/{docs.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setInspectionIndex(null);
            setView('saved');
          }}
          aria-current={view === 'saved' ? 'page' : undefined}
        >
          Saved ({saved.length})
        </button>
      </nav>

      <div className="cp-layout">
        <section className={`cp-work ${inspectedEvidence ? 'cp-work-inspecting' : ''}`} aria-label="Research answers">
          {view === 'ask' && (
            <>
              <div className="cp-question-heading">
                <p className="cp-eyebrow">Source-first research</p>
                <h2>Find the passage behind the answer.</h2>
                <p>
                  Search the text in your notes and documents. Read matching passages, follow their citations, compare
                  sources side-by-side, and export verified findings.
                </p>
              </div>

              <div className="cp-mode-note">
                <strong>Evidence retrieval comes first.</strong>
                <p>
                  {synthesisAvailable === null
                    ? 'Checking optional synthesis availability. Evidence search works without an AI model.'
                    : synthesisAvailable
                      ? 'Search returns source excerpts without an AI model. Optional AI synthesis is a separate action after you find evidence.'
                      : 'AI synthesis is unavailable in this demo environment. Search returns source excerpts; it does not generate an answer.'}
                </p>
              </div>

              <form className="cp-compose" onSubmit={(e) => void ask(e)}>
                <label className="cp-compose-label" htmlFor="clarity-question">
                  Your research question
                </label>
                <textarea
                  ref={questionRef}
                  id="clarity-question"
                  value={question}
                  onChange={(e) => {
                    setQuestion(e.target.value);
                    setSearchError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      void ask();
                    }
                  }}
                  aria-describedby="cp-search-help"
                  aria-invalid={!!searchError}
                  maxLength={1200}
                  rows={3}
                  placeholder="Ask a question about your sources…"
                />
                <div className="cp-compose-footer">
                  <span>
                    Searching {includedDocs.length} of {docs.length} sources ·{' '}
                    {includedDocs.some(isExample) ? 'Includes fictional samples' : 'Your collection'}
                  </span>
                  <div className="cp-compose-actions">
                    <button
                      type="button"
                      disabled={loading || includedDocs.length < 2}
                      onClick={() => runComparison()}
                      title={includedDocs.length < 2 ? 'Include at least 2 sources to compare' : undefined}
                    >
                      Compare sources
                    </button>
                    <button className="cp-primary" disabled={loading} type="submit">
                      {loading ? 'Searching…' : 'Search sources'} ↗
                    </button>
                  </div>
                </div>
              </form>
              <p id="cp-search-help" className="cp-search-help">
                Search up to {CLARITY_MAX_SOURCES} PDF, TXT, or Markdown sources · Ctrl/⌘ + Enter to search. Evidence
                queries run independently against included sources (no hidden chat memory).
              </p>
              {!answer && !loading && (
                <p className="cp-contextual-hint">
                  {docs.length === 0
                    ? 'Start by adding a source with Add Sources + (upload PDF, TXT, or MD, or paste notes), or load the fictional samples below.'
                    : includedDocs.length === 0
                      ? 'Include at least one source in Sources to enable search.'
                      : 'Choose Search sources to retrieve matching passages. Click any citation badge to inspect the exact source text (and page number for PDFs) beside your answer.'}
                </p>
              )}

              {!!sessionHistory.length && (
                <div className="cp-session-history" aria-label="Current session questions">
                  <div className="cp-session-top">
                    <span>Session history (independent queries)</span>
                    <button type="button" onClick={startNewSession}>
                      New session
                    </button>
                  </div>
                  <div className="cp-history-chips">
                    {sessionHistory.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={answeredQuestion === item.question && answer?.answer === item.result.answer}
                        onClick={() => {
                          setQuestion(item.question);
                          setAnsweredQuestion(item.question);
                          setAnswer(item.result);
                          setInspectionIndex(null);
                          setSourcesChangedSinceResult(false);
                        }}
                      >
                        {item.result.comparison ? 'Compare: ' : ''}
                        {item.question}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!!suggested.length && (
                <div className="cp-prompt-chips" aria-label="Example questions">
                  <p>Try a question from the fictional samples</p>
                  {suggested.map((item) => (
                    <button
                      key={item.question}
                      disabled={loading}
                      onClick={() => void ask(undefined, 'evidence', item.question)}
                    >
                      {item.question} <span aria-hidden="true">↗</span>
                    </button>
                  ))}
                </div>
              )}

              {!answer && !loading && (!searchError || !docs.length) && (
                <section className="cp-initial" aria-label="Available source collection">
                  <h3>{docs.some(isExample) ? 'Start with the fictional collection' : 'Your source collection'}</h3>
                  <p>
                    {docs.some(isExample)
                      ? 'These documents demonstrate the interface. They are invented examples, not interviews, research findings, or published references.'
                      : 'Search your imported text. Only passages in included sources can be retrieved.'}
                  </p>
                  <div className="cp-initial-sources">
                    {docs.map((doc) => (
                      <button
                        key={doc.id}
                        className={doc.included === false ? 'is-excluded' : undefined}
                        onClick={() => {
                          setActiveSource(doc.id);
                          setSidebar(true);
                        }}
                      >
                        <strong>
                          [{doc.id}] {doc.title}
                        </strong>
                        <span>
                          {doc.included === false
                            ? 'Excluded from search'
                            : isExample(doc)
                              ? 'Fictional sample document'
                              : 'Your document'}{' '}
                          · Read source ↗
                        </span>
                      </button>
                    ))}
                  </div>
                  {!docs.length && <button onClick={loadSamples}>Load fictional samples</button>}
                </section>
              )}

              {searchError && (
                <div className="cp-error" role="alert">
                  <p>{searchError}</p>
                  {retryRef.current && (
                    <button
                      disabled={loading}
                      onClick={() => {
                        const retry = retryRef.current;
                        if (retry) void ask(undefined, retry.mode, retry.question);
                      }}
                    >
                      Try search again
                    </button>
                  )}
                </div>
              )}
              {error && (
                <p className="cp-error" role="alert">
                  {error}
                </p>
              )}

              <div
                className={`cp-inspection-layout ${inspectedEvidence ? 'is-inspecting' : ''}`}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && inspectedEvidence) {
                    event.preventDefault();
                    event.stopPropagation();
                    closeInspection();
                  }
                }}
              >
                <div className="cp-results" ref={resultRef} tabIndex={-1} aria-live="polite" aria-busy={loading}>
                  {loading ? (
                    <div className="cp-loading" role="status">
                      <strong>
                        {loadingMode === 'ai' ? 'Generating an AI synthesis…' : 'Searching your sources…'}
                      </strong>
                      <p>
                        {loadingMode === 'ai'
                          ? 'Only matching excerpts are sent to the model. Generated claims still need source verification.'
                          : 'Looking for matching passages. No AI model is involved in evidence search.'}
                      </p>
                    </div>
                  ) : (
                    answer && (
                      <>
                        <section className="cp-response" aria-labelledby="cp-response-title">
                          <div className="cp-results-header">
                            <div>
                              <p className="cp-eyebrow">
                                {answer.comparison
                                  ? 'Side-by-side source comparison'
                                  : answer.mode === 'ai'
                                    ? 'AI-generated synthesis'
                                    : 'Evidence search response'}
                              </p>
                              <h3 id="cp-response-title">
                                {noResults ? 'No matching evidence found' : answeredQuestion}
                              </h3>
                            </div>
                          </div>

                          <p className="cp-answer-notice">
                            {answer.mode === 'evidence' ? EVIDENCE_NOTICE : answer.note}
                          </p>

                          {sourcesChangedSinceResult && (
                            <p className="cp-stale-banner" role="status">
                              Sources or scope changed since this result ran. Re-run search to reflect your latest
                              selection.
                            </p>
                          )}

                          {answer.warning && (
                            <p className="cp-error" role="status">
                              {answer.warning}
                            </p>
                          )}

                          {!!answer.evidence.length && (
                            <div className="cp-evidence-quality" aria-label="Evidence coverage summary">
                              <span>
                                <strong>{answer.evidence.length}</strong>{' '}
                                {answer.evidence.length === 1 ? 'supporting passage' : 'supporting passages'}
                              </span>
                              <span>
                                <strong>{distinctSourceCount}</strong> distinct{' '}
                                {distinctSourceCount === 1 ? 'source' : 'sources'}
                              </span>
                              <span>
                                <strong>{unmatchedIncludedCount}</strong> included{' '}
                                {unmatchedIncludedCount === 1 ? 'source' : 'sources'} with no direct match
                              </span>
                            </div>
                          )}

                          <p className="cp-answer-copy">{answerText(answer.answer)}</p>

                          {noResults ? (
                            <div className="cp-empty-actions">
                              <p>
                                Try words used in a source, choose an example question, or add a relevant document.
                                Nothing has been inferred beyond the collection.
                              </p>
                              <button onClick={() => questionRef.current?.focus()}>Edit question</button>
                              <button onClick={() => setView('sources')}>Review sources</button>
                            </div>
                          ) : (
                            <div className="cp-answer-actions">
                              <button onClick={copyAnswer}>Copy</button>
                              <button onClick={saveCurrent} aria-pressed={savedAnswer}>
                                {savedAnswer ? 'Saved ✓' : 'Save answer'}
                              </button>
                              <button onClick={exportCurrentMarkdown}>Export Markdown</button>
                              <button
                                onClick={() => {
                                  setQuestion('');
                                  questionRef.current?.focus();
                                  setNotice('Ask an independent follow-up question against your included sources.');
                                }}
                              >
                                Ask Follow-Up
                              </button>
                              {synthesisAvailable && answer.mode === 'evidence' && !answer.comparison && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmingAiSend(true)}
                                >
                                  Generate AI synthesis
                                </button>
                              )}
                            </div>
                          )}
                          {confirmingAiSend && synthesisAvailable && !noResults && answer.mode === 'evidence' && !answer.comparison && (
                            <div className="cp-ai-consent" role="region" aria-label="Confirm sending excerpts to AI service">
                              <strong>Send excerpts to Anthropic for synthesis?</strong>
                              <p>
                                This sends your question and the {Math.min(5, answer.evidence.length)} matching{' '}
                                {answer.evidence.length === 1 ? 'excerpt' : 'excerpts'} below to Anthropic’s API. Your
                                full documents stay in this browser.
                              </p>
                              <div className="cp-ai-consent-actions">
                                <button
                                  type="button"
                                  className="cp-primary"
                                  onClick={() => void ask(undefined, 'ai', answeredQuestion)}
                                >
                                  Send excerpts &amp; synthesize
                                </button>
                                <button type="button" onClick={() => setConfirmingAiSend(false)}>
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                          {synthesisAvailable && !confirmingAiSend && !noResults && answer.mode === 'evidence' && !answer.comparison && (
                            <p className="cp-search-help">
                              Optional synthesis sends matching excerpts to Anthropic only after you confirm. Verify
                              its claims against the sources.
                            </p>
                          )}
                        </section>

                        {answer.comparison ? (
                          <section className="cp-comparison" aria-labelledby="cp-compare-title">
                            <h3 id="cp-compare-title">Compare passages side by side</h3>
                            <p className="cp-compare-note">
                              Term overlap is computed directly from matched excerpts — verify agreements and
                              contradictions in the quoted passages below.
                            </p>
                            {includedDocs.length >= 2 && (
                              <div className="cp-compare-pickers">
                                <label>
                                  <span>Source A</span>
                                  <select
                                    value={compareA}
                                    onChange={(e) => {
                                      const nextA = e.target.value;
                                      const nextB =
                                        compareB === nextA
                                          ? includedDocs.find((d) => d.id !== nextA)?.id || compareB
                                          : compareB;
                                      setCompareA(nextA);
                                      setCompareB(nextB);
                                      runComparison([nextA, nextB]);
                                    }}
                                  >
                                    {includedDocs.map((d) => (
                                      <option key={d.id} value={d.id}>
                                        [{d.id}] {d.title}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <label>
                                  <span>Source B</span>
                                  <select
                                    value={compareB}
                                    onChange={(e) => {
                                      const nextB = e.target.value;
                                      const nextA =
                                        compareA === nextB
                                          ? includedDocs.find((d) => d.id !== nextB)?.id || compareA
                                          : compareA;
                                      setCompareA(nextA);
                                      setCompareB(nextB);
                                      runComparison([nextA, nextB]);
                                    }}
                                  >
                                    {includedDocs.map((d) => (
                                      <option key={d.id} value={d.id}>
                                        [{d.id}] {d.title}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              </div>
                            )}
                            {(answer.comparison.sharedTerms.length > 0 ||
                              answer.comparison.missingSources.length > 0) && (
                              <div className="cp-compare-summary">
                                {answer.comparison.sharedTerms.length > 0 && (
                                  <div>
                                    <strong>Shared terms in matched passages</strong>
                                    <p>{answer.comparison.sharedTerms.join(', ')}</p>
                                  </div>
                                )}
                                {answer.comparison.missingSources.length > 0 && (
                                  <div>
                                    <strong>No direct match in</strong>
                                    <p>{answer.comparison.missingSources.join(', ')}</p>
                                  </div>
                                )}
                              </div>
                            )}
                            <div className="cp-compare-grid">
                              {answer.comparison.groups.map((group) => (
                                <article
                                  key={group.sourceId}
                                  className={`cp-compare-col ${group.hasMatch ? '' : 'is-empty'}`}
                                >
                                  <header>
                                    <strong>
                                      [{group.sourceId}] {group.title}
                                    </strong>
                                    <span>
                                      {group.hasMatch
                                        ? `${group.passages.length} ${group.passages.length === 1 ? 'passage' : 'passages'}`
                                        : 'No match'}
                                    </span>
                                  </header>
                                  {group.passages.length ? (
                                    group.passages.map((ev, i) => {
                                      const idx = evidenceIndexOf(ev);
                                      return (
                                        <div key={`${group.sourceId}-${i}`} className="cp-compare-passage">
                                          <blockquote>“{ev.quote}”</blockquote>
                                          <button
                                            type="button"
                                            className="cp-inline-citation"
                                            onClick={(event) => inspectSource(ev.sourceId, event.currentTarget, idx)}
                                            aria-controls={inspectorId}
                                            aria-expanded={inspectionIndex === idx && !!inspectedEvidence}
                                          >
                                            [{ev.sourceId}
                                            {typeof ev.page === 'number' ? ` · p. ${ev.page}` : ''}] Inspect passage ↗
                                          </button>
                                        </div>
                                      );
                                    })
                                  ) : (
                                    <p className="cp-compare-empty">
                                      No direct passage matched this question in this source.
                                    </p>
                                  )}
                                  {group.uniqueTerms.length > 0 && (
                                    <p className="cp-compare-unique">
                                      Distinct terms: {group.uniqueTerms.join(', ')}
                                    </p>
                                  )}
                                </article>
                              ))}
                            </div>
                          </section>
                        ) : (
                          !!answer.evidence.length && (
                            <section className="cp-evidence-section" aria-labelledby="cp-evidence-title">
                              <h3 id="cp-evidence-title">
                                Supporting evidence{' '}
                                <span>
                                  ({answer.evidence.length} {answer.evidence.length === 1 ? 'passage' : 'passages'})
                                </span>
                              </h3>
                              <p>
                                Quoted directly from your collection. Open a citation to inspect the passage in its
                                original document.
                              </p>
                              {answer.evidence.map((ev, index) => (
                                <article className="cp-evidence-card" key={`${ev.sourceId}-${index}`}>
                                  <div>
                                    <strong>{ev.title}</strong>
                                    <span>
                                      {typeof ev.page === 'number' ? `Page ${ev.page} · ` : ''}
                                      {docs.some((doc) => doc.id === ev.sourceId && isExample(doc))
                                        ? 'Fictional sample'
                                        : docs.some((doc) => doc.id === ev.sourceId && doc.kind === 'pdf')
                                          ? 'Your PDF'
                                          : 'Your document'}
                                    </span>
                                  </div>
                                  <blockquote className="cp-quoted-answer">“{ev.quote}”</blockquote>
                                  <button
                                    className="cp-inline-citation"
                                    onClick={(event) => inspectSource(ev.sourceId, event.currentTarget, index)}
                                    aria-controls={inspectorId}
                                    aria-expanded={inspectionIndex === index && !!inspectedEvidence}
                                    aria-label={`Inspect supporting source ${ev.sourceId}${typeof ev.page === 'number' ? ` page ${ev.page}` : ''}`}
                                  >
                                    [{ev.sourceId}
                                    {typeof ev.page === 'number' ? ` · p. ${ev.page}` : ''}] Read original source ↗
                                  </button>
                                </article>
                              ))}
                            </section>
                          )
                        )}
                      </>
                    )
                  )}
                </div>

                {inspectedEvidence && answer && inspectionIndex !== null && (
                  <CitationInspector
                    focusRequest={inspectionRequest}
                    id={inspectorId}
                    evidence={inspectedEvidence}
                    source={inspectedSource}
                    fictional={inspectedFictional}
                    staleRevision={inspectedStale}
                    question={answeredQuestion}
                    mode={answer.mode}
                    index={inspectionIndex}
                    total={answer.evidence.length}
                    onClose={closeInspection}
                    onNavigate={setInspectionIndex}
                  />
                )}
              </div>
            </>
          )}

          {view === 'sources' && (
            <section className="cp-sources-view" aria-labelledby="cp-sources-heading">
              <div className="cp-results-header">
                <div>
                  <p className="cp-eyebrow">Research materials</p>
                  <h2 id="cp-sources-heading">
                    Sources ({includedDocs.length} of {docs.length} included)
                  </h2>
                </div>
                <div className="cp-source-view-actions">
                  <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding}>
                    {adding ? 'Cancel paste' : 'Paste source'}
                  </button>
                  <label className="cp-upload">
                    Import file
                    <input
                      type="file"
                      accept=".pdf,.txt,.md,.csv,.json,application/pdf,text/plain,text/markdown"
                      multiple
                      disabled={loading || !!importProgress}
                      onChange={importFiles}
                    />
                  </label>
                  <button type="button" onClick={() => setView('ask')}>
                    Back to Research
                  </button>
                </div>
              </div>
              <p className="cp-section-lead">
                Up to {CLARITY_MAX_SOURCES} PDF (text-based, max 10 MB), TXT, MD, CSV, or JSON sources (
                {CLARITY_MAX_CHARS.toLocaleString()} chars each). All files are processed and stored locally in this
                browser — scanned PDFs and OCR are not supported.
              </p>

              <div
                className={`cp-dropzone ${dragActive ? 'is-active' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleFileDrop}
              >
                <span>
                  {importProgress
                    ? importProgress
                    : 'Drag and drop PDF, TXT, or Markdown files here — processed and stored in your browser.'}
                </span>
              </div>

              {adding && (
                <form
                  className="cp-add-source cp-add-source-inline"
                  onSubmit={(e) => {
                    e.preventDefault();
                    addSource();
                  }}
                >
                  <label htmlFor="cp-main-title">Source title</label>
                  <input
                    id="cp-main-title"
                    value={draftTitle}
                    maxLength={120}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="Interview notes or report title"
                    required
                  />
                  <label htmlFor="cp-main-body">Source text</label>
                  <textarea
                    id="cp-main-body"
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    rows={6}
                    minLength={30}
                    maxLength={CLARITY_MAX_CHARS}
                    placeholder="Paste your research notes or document text…"
                    required
                  />
                  <div className="cp-compose-footer">
                    <span>{formatLength(draftBody)}</span>
                    <button className="cp-primary" disabled={loading} type="submit">
                      Add source
                    </button>
                  </div>
                </form>
              )}

              {error && (
                <p className="cp-error" role="alert">
                  {error}
                </p>
              )}

              <div className="cp-source-manager-list">
                {docs.map((doc) => {
                  const isEditing = editingId === doc.id;
                  const refCount = saved.filter(
                    (s) => s.sourceIds?.includes(doc.id) || s.result?.evidence.some((e) => e.sourceId === doc.id)
                  ).length;
                  return (
                    <article key={doc.id} className={`cp-source-card ${doc.included === false ? 'is-excluded' : ''}`}>
                      {isEditing ? (
                        <div className="cp-edit-form">
                          <label htmlFor={`edit-title-${doc.id}`}>Title</label>
                          <input
                            id={`edit-title-${doc.id}`}
                            value={editTitle}
                            maxLength={120}
                            onChange={(e) => setEditTitle(e.target.value)}
                          />
                          <label htmlFor={`edit-body-${doc.id}`}>Content</label>
                          <textarea
                            id={`edit-body-${doc.id}`}
                            rows={6}
                            value={editBody}
                            maxLength={CLARITY_MAX_CHARS}
                            onChange={(e) => setEditBody(e.target.value)}
                          />
                          <div className="cp-source-card-actions">
                            <button type="button" className="cp-primary" onClick={saveEditSource}>
                              Save changes
                            </button>
                            <button type="button" onClick={() => setEditingId(null)}>
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="cp-source-card-top">
                            <label className="cp-scope-toggle">
                              <input
                                type="checkbox"
                                checked={doc.included !== false}
                                onChange={() => toggleSourceIncluded(doc.id)}
                              />
                              <span>Include in search</span>
                            </label>
                            <span className="cp-source-meta">
                              [{doc.id}] ·{' '}
                              {isExample(doc)
                                ? 'Fictional sample'
                                : doc.kind === 'pdf'
                                  ? `PDF · ${doc.pageCount ?? doc.pages?.length ?? 1} ${(doc.pageCount ?? doc.pages?.length ?? 1) === 1 ? 'page' : 'pages'}`
                                  : doc.kind === 'file'
                                    ? 'File'
                                    : 'Pasted'}{' '}
                              · {formatLength(doc.body)}
                              {doc.importedAt ? ` · ${doc.importedAt}` : ''}
                            </span>
                          </div>
                          <h3>{doc.title}</h3>
                          <p className="cp-source-snippet">
                            {doc.body.slice(0, 220)}
                            {doc.body.length > 220 ? '…' : ''}
                          </p>
                          {refCount > 0 && (
                            <p className="cp-source-refnote">
                              Referenced in {refCount} saved {refCount === 1 ? 'finding' : 'findings'}
                            </p>
                          )}
                          <div className="cp-source-card-actions">
                            <button type="button" onClick={() => startEditSource(doc)}>
                              Edit source
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSource(doc.id);
                                setSidebar(true);
                              }}
                            >
                              Inspect text
                            </button>
                            <button
                              type="button"
                              className={pendingDeleteId === doc.id ? 'cp-danger' : undefined}
                              onClick={() => removeSource(doc.id)}
                            >
                              {pendingDeleteId === doc.id ? 'Confirm remove' : 'Remove'}
                            </button>
                            {pendingDeleteId === doc.id && (
                              <button type="button" onClick={() => setPendingDeleteId(null)}>
                                Keep source
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </article>
                  );
                })}
                {!docs.length && (
                  <div className="product-empty">
                    <h3>No sources yet</h3>
                    <p>Paste text, import a file, or load the fictional demo collection.</p>
                    <button type="button" onClick={loadSamples}>
                      Load fictional samples
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {view === 'saved' && (
            <section className="cp-saved-view" aria-label="Saved research">
              <div className="cp-results-header">
                <h2>Saved research</h2>
                <div className="cp-saved-toolbar">
                  {saved.length > 0 && (
                    <button type="button" onClick={exportAllSaved}>
                      Export all Markdown
                    </button>
                  )}
                  <button type="button" onClick={exportBackup}>
                    Export backup JSON
                  </button>
                  <label className="cp-upload">
                    Restore JSON
                    <input
                      id={backupInputId}
                      type="file"
                      accept=".json,application/json"
                      onChange={importBackup}
                    />
                  </label>
                  <button type="button" onClick={() => setView('ask')}>
                    Ask a question
                  </button>
                </div>
              </div>
              <p className="cp-section-lead">
                Stored locally in this browser — not synced across devices. Removing a source preserves quoted excerpts
                and marks affected findings as stale.
              </p>

              {error && (
                <p className="cp-error" role="alert">
                  {error}
                </p>
              )}

              {saved.length > 0 && (
                <div className="cp-saved-search">
                  <label htmlFor="cp-saved-filter" className="sr-only">
                    Search saved research
                  </label>
                  <input
                    id="cp-saved-filter"
                    type="search"
                    value={savedSearch}
                    onChange={(e) => setSavedSearch(e.target.value)}
                    placeholder="Search saved questions, titles, or findings…"
                  />
                </div>
              )}

              {filteredSaved.length ? (
                filteredSaved.map((s) => {
                  const staleIds = getStaleSourceIds(s, docs);
                  return (
                    <article key={s.id}>
                      <div className="cp-saved-meta">
                        <small>
                          {s.result?.comparison
                            ? 'Source comparison'
                            : s.mode === 'ai'
                              ? 'AI synthesis'
                              : 'Evidence search'}{' '}
                          · {s.date}
                          {s.result?.evidence.length
                            ? ` · ${s.result.evidence.length} ${s.result.evidence.length === 1 ? 'citation' : 'citations'}`
                            : ''}
                        </small>
                        {staleIds.length > 0 && (
                          <span className="cp-stale-pill">
                            Source changed/removed: {staleIds.join(', ')}
                          </span>
                        )}
                      </div>
                      {renamingId === s.id ? (
                        <div className="cp-rename-row">
                          <label htmlFor={`rename-${s.id}`} className="sr-only">
                            Rename saved finding
                          </label>
                          <input
                            id={`rename-${s.id}`}
                            value={renameDraft}
                            maxLength={120}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveRename(s.id);
                              if (e.key === 'Escape') setRenamingId(null);
                            }}
                          />
                          <button type="button" className="cp-primary" onClick={() => saveRename(s.id)}>
                            Save title
                          </button>
                          <button type="button" onClick={() => setRenamingId(null)}>
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <h3>{s.title || s.question}</h3>
                      )}
                      {s.title && <p className="cp-saved-question">Question: {s.question}</p>}
                      <p>{s.answer}</p>
                      <div className="cp-saved-actions">
                        <button
                          type="button"
                          onClick={() => {
                            setQuestion(s.question);
                            setAnsweredQuestion(s.question);
                            setAnswer(s.result ?? null);
                            setSourcesChangedSinceResult(staleIds.length > 0);
                            setView('ask');
                          }}
                        >
                          Open research
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(s.id);
                            setRenameDraft(s.title || s.question);
                          }}
                        >
                          Rename
                        </button>
                        <button type="button" onClick={() => exportSavedMarkdown(s)}>
                          Export Markdown
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateSaved((prev) => prev.filter((x) => x.id !== s.id));
                            setNotice('Deleted saved finding.');
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  );
                })
              ) : saved.length ? (
                <div className="product-empty">
                  <h3>No saved findings match “{savedSearch}”</h3>
                  <button type="button" onClick={() => setSavedSearch('')}>
                    Clear search
                  </button>
                </div>
              ) : (
                <div className="product-empty">
                  <h3>No saved answers yet</h3>
                  <button type="button" onClick={() => setView('ask')}>
                    Ask your first question
                  </button>
                </div>
              )}
            </section>
          )}

          {notice && (
            <p className="cp-status" role="status">
              {notice}
            </p>
          )}
        </section>

        {sidebar && (
          <aside
            ref={sourcePanelRef}
            tabIndex={-1}
            className="cp-source-panel"
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                closeLibrary();
              }
            }}
            aria-label="Research library"
          >
            <div className="cp-library-top">
              <h2>Research library</h2>
              <button onClick={closeLibrary} aria-label="Close research library">
                ×
              </button>
            </div>
            <nav aria-label="Clarity navigation">
              <button onClick={() => setView('ask')} aria-current={view === 'ask' ? 'page' : undefined}>
                Ask
              </button>
              <button onClick={() => setView('saved')} aria-current={view === 'saved' ? 'page' : undefined}>
                Saved answers ({saved.length})
              </button>
            </nav>
            <div className="cp-source-actions">
              <button onClick={() => setAdding(!adding)} aria-expanded={adding}>
                Paste source
              </button>
              <label className="cp-upload">
                Import file
                <input
                  id={sourceInputId}
                  type="file"
                  accept=".pdf,.txt,.md,.csv,.json,application/pdf,text/plain,text/markdown"
                  multiple
                  disabled={loading || !!importProgress}
                  onChange={importFiles}
                />
              </label>
            </div>
            {adding && (
              <form
                className="cp-add-source"
                onSubmit={(e) => {
                  e.preventDefault();
                  addSource();
                }}
              >
                <label htmlFor="cp-title">Source title</label>
                <input
                  id="cp-title"
                  value={draftTitle}
                  maxLength={120}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Article notes"
                  required
                />
                <label htmlFor="cp-body">Source text</label>
                <textarea
                  id="cp-body"
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  rows={5}
                  minLength={30}
                  maxLength={CLARITY_MAX_CHARS}
                  placeholder="Paste your notes…"
                  required
                />
                <button className="cp-primary" disabled={loading} type="submit">
                  Add source
                </button>
              </form>
            )}
            {error && (
              <p className="cp-error" role="alert">
                {error}
              </p>
            )}
            <label className="cp-search-label" htmlFor="cp-search">
              Find a source
            </label>
            <input
              id="cp-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sources…"
            />
            <div className="cp-source-list">
              {shown.map((doc) => (
                <div className={`cp-source ${doc.included === false ? 'is-excluded' : ''}`} key={doc.id}>
                  <button onClick={() => setActiveSource(doc.id)} aria-pressed={activeSource === doc.id}>
                    <strong>{doc.title}</strong>
                    <small>
                      {doc.included === false
                        ? 'Excluded · '
                        : ''}
                      {isExample(doc) ? 'Fictional sample' : 'Your document'} · {formatLength(doc.body)}
                    </small>
                  </button>
                  <button
                    aria-label={doc.included === false ? `Include ${doc.title}` : `Exclude ${doc.title}`}
                    aria-pressed={doc.included !== false}
                    onClick={() => toggleSourceIncluded(doc.id)}
                    title={doc.included === false ? 'Include in search' : 'Exclude from search'}
                    style={{ whiteSpace: 'nowrap', fontSize: 12 }}
                  >
                    {doc.included === false ? '○ Out' : '● In'}
                  </button>
                  <button
                    aria-label={`Remove ${doc.title}`}
                    disabled={loading}
                    onClick={() => removeSource(doc.id)}
                    style={{ whiteSpace: 'nowrap', fontSize: 12 }}
                  >
                    Remove
                  </button>
                </div>
              ))}
              {!shown.length && <p>No sources match. Clear the search or add a source.</p>}
            </div>
            {current && (
              <div className="cp-source-excerpt">
                <h3>{current.title}</h3>
                <p className="cp-source-kind">
                  {isExample(current) ? 'Fictional sample document — not actual research.' : 'Your document'}
                </p>
                {selectedEvidence && (
                  <div className="cp-matched-excerpt">
                    <strong>Supporting passage</strong>
                    <blockquote>
                      <mark>{selectedEvidence.quote}</mark>
                    </blockquote>
                  </div>
                )}
                <details className="cp-full-source" open={!!selectedEvidence}>
                  <summary>Read full source text</summary>
                  <p>{highlight(current.body, selectedEvidence?.quote)}</p>
                </details>
              </div>
            )}
            <details className="cp-privacy">
              <summary>Privacy &amp; source limits</summary>
              <p>
                Up to {CLARITY_MAX_SOURCES} PDF (text-based, max 10 MB), TXT, MD, CSV, or JSON documents,{' '}
                {CLARITY_MAX_CHARS.toLocaleString()} chars each. PDFs are parsed locally in your browser (scanned PDFs
                and OCR are not supported). Sources and saved answers stay in this browser. Questions and included
                sources are sent to this site’s server for text retrieval. Matching excerpts are sent to Anthropic only
                after you explicitly confirm AI synthesis, if it is available. Evidence search does not use a model.
                Sample sources are fictional.
              </p>
            </details>
          </aside>
        )}
      </div>
    </div>
  );
}
