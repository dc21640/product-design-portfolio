/** Source-first retrieval and comparison helpers shared by the Clarity API and tests. */
export type SourcePage = {
  page: number;
  text: string;
};

export type ResearchSource = {
  id: string;
  title: string;
  body: string;
  kind?: 'sample' | 'text' | 'file' | 'pdf';
  fileName?: string;
  importedAt?: string;
  included?: boolean;
  revision?: number;
  pages?: SourcePage[];
  pageCount?: number;
};

export type Evidence = {
  sourceId: string;
  title: string;
  quote: string;
  score: number;
  page?: number;
};

export type SourceComparisonGroup = {
  sourceId: string;
  title: string;
  passages: Evidence[];
  hasMatch: boolean;
  uniqueTerms: string[];
};

export type SourceComparison = {
  question: string;
  groups: SourceComparisonGroup[];
  sharedTerms: string[];
  missingSources: string[];
  matchedSourceCount: number;
};

const STOP = new Set(
  'a an the and or of for on at with to from in by how why what which when where who does do is are was were it this that these those about can could should would will i me my we our you your be been as into using use through have has had they their them find tell help explain compare between versus vs does agree differ difference both only very more most some any than then also just such each'.split(
    ' '
  )
);

export function terms(text: string): string[] {
  const raw = text.toLowerCase().match(/[a-z0-9]{2,}/g) || [];
  return [...new Set(raw.filter((word) => (word.length >= 3 || /\d/.test(word)) && !STOP.has(word)))];
}

function splitLongSegment(segment: string, maxLen = 520): string[] {
  if (segment.length <= maxLen) return [segment];
  const words = segment.split(/\s+/);
  const parts: string[] = [];
  let current = '';
  for (const word of words) {
    if (!word) continue;
    if (word.length > maxLen) {
      if (current) {
        parts.push(current.trim());
        current = '';
      }
      for (let i = 0; i < word.length; i += maxLen) {
        parts.push(word.slice(i, i + maxLen));
      }
      continue;
    }
    if ((current + ' ' + word).length > maxLen && current) {
      parts.push(current.trim());
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

export function chunkSource(body: string): string[] {
  const text = body.replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim();
  if (!text) return [];
  const rawSentences = (text.match(/[^.!?\n]+(?:[.!?]+|\n|$)/g) || [text])
    .map((x) => x.trim())
    .filter(Boolean);
  const sentences = rawSentences.flatMap((s) => splitLongSegment(s, 520));
  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if ((current + ' ' + sentence).length > 420 && current) {
      chunks.push(current.trim());
      current = '';
    }
    current += `${current ? ' ' : ''}${sentence}`;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length ? chunks : [text.slice(0, 520)];
}

export function retrieve(question: string, sources: ResearchSource[], max = 5): Evidence[] {
  const qTerms = terms(question);
  if (!qTerms.length) return [];
  const ranked = sources
    .flatMap((source) => {
      const units: { quote: string; page?: number }[] =
        source.pages && source.pages.length > 0
          ? source.pages.flatMap((pg) => chunkSource(pg.text).map((quote) => ({ quote, page: pg.page })))
          : chunkSource(source.body).map((quote) => ({ quote, page: undefined }));
      return units.map(({ quote, page }, index) => {
        const q = quote.toLowerCase();
        const matches = qTerms.filter((t) => q.includes(t));
        const evidence: Evidence = {
          sourceId: source.id,
          title: source.title,
          quote,
          score: matches.length * 10 + (qTerms.length && matches.length === qTerms.length ? 8 : 0) - index * 0.03,
        };
        if (typeof page === 'number' && page >= 1) evidence.page = page;
        return evidence;
      });
    })
    .sort((a, b) => b.score - a.score);
  const dedup = new Set<string>();
  return ranked
    .filter((e) => {
      const id = `${e.sourceId}:${e.page ?? 0}:${e.quote.slice(0, 100)}`;
      if (dedup.has(id)) return false;
      dedup.add(id);
      return true;
    })
    .slice(0, max);
}

/** Deterministic, non-LLM side-by-side evidence comparison across selected sources. */
export function compareSources(question: string, sources: ResearchSource[], perSource = 2): SourceComparison {
  const qTerms = terms(question);
  const rawGroups = sources.map((source) => {
    const passages = retrieve(question, [source], perSource).filter((e) => e.score >= 8);
    const passageText = passages.map((p) => p.quote.toLowerCase()).join(' ');
    const presentTerms = [...qTerms, ...terms(passageText)].filter((t) => passageText.includes(t));
    return {
      sourceId: source.id,
      title: source.title,
      passages,
      hasMatch: passages.length > 0,
      termSet: new Set(presentTerms),
    };
  });

  const matched = rawGroups.filter((g) => g.hasMatch);
  const termCounts = new Map<string, number>();
  for (const group of matched) {
    for (const term of group.termSet) {
      termCounts.set(term, (termCounts.get(term) || 0) + 1);
    }
  }

  const sharedTerms = [...termCounts.entries()]
    .filter(([term, count]) => count >= 2 && (qTerms.includes(term) || term.length >= 4))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([term]) => term)
    .slice(0, 10);

  const groups: SourceComparisonGroup[] = rawGroups.map((group) => ({
    sourceId: group.sourceId,
    title: group.title,
    passages: group.passages,
    hasMatch: group.hasMatch,
    uniqueTerms: group.hasMatch
      ? [...group.termSet]
          .filter((term) => termCounts.get(term) === 1 && term.length >= 5)
          .slice(0, 6)
      : [],
  }));

  return {
    question: question.trim(),
    groups,
    sharedTerms,
    missingSources: groups.filter((g) => !g.hasMatch).map((g) => g.title),
    matchedSourceCount: matched.length,
  };
}
