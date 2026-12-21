import rawIndex from '@/data/searchIndex.json';

interface SearchHeading {
  text: string;
  id: string;
}

interface SearchKeyword {
  text: string;
  anchor?: string;
}

interface SearchEntry {
  title: string;
  description: string;
  headings: SearchHeading[];
  keywords: (string | SearchKeyword)[];
}

export interface InnerSearchMatch {
  type: 'section' | 'keyword' | 'summary';
  label: string;
  anchor?: string;
  /** Exact concept or query text to locate and highlight inside the lesson page */
  highlight?: string;
}

export interface TopicSearchResult {
  matched: boolean;
  innerMatch: InnerSearchMatch | null;
}

const searchIndex = rawIndex as Record<string, SearchEntry>;

export function tokenVariants(token: string): string[] {
  const variants = [token];
  if (token.length >= 5 && token.endsWith('ies')) {
    variants.push(token.slice(0, -3) + 'y');
  } else if (
    token.length >= 5 &&
    (token.endsWith('ses') ||
      token.endsWith('xes') ||
      token.endsWith('ches') ||
      token.endsWith('shes'))
  ) {
    variants.push(token.slice(0, -2));
  } else if (
    token.length >= 5 &&
    token.endsWith('s') &&
    !token.endsWith('ss') &&
    !token.endsWith('is') &&
    !token.endsWith('us')
  ) {
    variants.push(token.slice(0, -1));
  }
  return variants;
}

export function matchesAllTokens(haystack: string, tokens: string[]): boolean {
  const lower = haystack.toLowerCase();
  return tokens.every((t) => tokenVariants(t).some((v) => lower.includes(v)));
}

function normalizeKeyword(entry: string | SearchKeyword): SearchKeyword {
  return typeof entry === 'string' ? { text: entry } : entry;
}

/**
 * Checks whether a query matches inside a lesson's headings, keywords, or summary.
 */
export function getInnerSearchMatch(
  subSlug: string,
  normalizedQuery: string,
): InnerSearchMatch | null {
  if (!normalizedQuery) return null;
  const entry = searchIndex[subSlug];
  if (!entry) return null;

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;

  // 1. Exact phrase match in headings, then multi-token match in headings
  const headingHit =
    entry.headings.find((h) => h.text.toLowerCase().includes(normalizedQuery)) ??
    entry.headings.find((h) => matchesAllTokens(h.text, tokens));
  if (headingHit) {
    return {
      type: 'section',
      label: headingHit.text,
      anchor: headingHit.id,
      highlight: normalizedQuery,
    };
  }

  // 2. Exact phrase or multi-token match in keywords (prefer concise concept labels over long sentences)
  const normalizedKeywords = entry.keywords.map(normalizeKeyword);
  const pickBestKeyword = (predicate: (k: SearchKeyword) => boolean): SearchKeyword | undefined => {
    const matches = normalizedKeywords.filter(predicate);
    if (matches.length <= 1) return matches[0];
    return matches.reduce((best, cur) => (cur.text.length < best.text.length ? cur : best));
  };
  const keywordHit =
    pickBestKeyword((k) => k.text.toLowerCase().includes(normalizedQuery)) ??
    pickBestKeyword((k) => matchesAllTokens(k.text, tokens));
  if (keywordHit) {
    return {
      type: 'keyword',
      label: keywordHit.text,
      anchor: keywordHit.anchor,
      highlight: keywordHit.text,
    };
  }

  // 3. Combined keyword + its parent heading match (e.g. "euclidean distances" -> heading "Distances..." + keyword "L2 (Euclidean, p = 2)")
  if (tokens.length > 1) {
    const headingById = new Map(entry.headings.map((h) => [h.id, h.text]));
    const combinedHit = normalizedKeywords.find((k) => {
      if (!k.anchor) return false;
      const headingText = headingById.get(k.anchor);
      if (!headingText) return false;
      const kwLower = k.text.toLowerCase();
      const kwMatchesAny = tokens.some((t) => tokenVariants(t).some((v) => kwLower.includes(v)));
      return kwMatchesAny && matchesAllTokens(`${k.text} ${headingText}`, tokens);
    });
    if (combinedHit) {
      return {
        type: 'keyword',
        label: combinedHit.text,
        anchor: combinedHit.anchor,
        highlight: combinedHit.text,
      };
    }
  }

  // 4. Description match
  if (matchesAllTokens(entry.description, tokens)) {
    return {
      type: 'summary',
      label: entry.description,
      highlight: normalizedQuery,
    };
  }

  return null;
}

/**
 * Matches a search query against TOC metadata AND inner lesson headings/keywords.
 */
export function matchesTopicSearch(
  partTitle: string,
  chapterTitle: string,
  subTitle: string,
  subSlug: string,
  normalizedQuery: string,
): TopicSearchResult {
  if (!normalizedQuery) {
    return { matched: true, innerMatch: null };
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const tocText = `${partTitle} ${chapterTitle} ${subTitle}`;
  const tocMatch =
    tocText.toLowerCase().includes(normalizedQuery) ||
    matchesAllTokens(tocText, tokens);

  const subIdentity = `${subTitle} ${subSlug.replace(/-/g, ' ')}`;
  const directTopicMatch =
    subIdentity.toLowerCase().includes(normalizedQuery) ||
    matchesAllTokens(subIdentity, tokens);

  const innerMatch = directTopicMatch ? null : getInnerSearchMatch(subSlug, normalizedQuery);

  return {
    matched: tocMatch || innerMatch !== null,
    innerMatch,
  };
}

/**
 * Builds a deep-link href that jumps straight to the matched section/keyword inside a lesson.
 */
export function buildTopicSearchHref(
  basePath: string,
  inner: InnerSearchMatch | null,
  rawQuery?: string,
): string {
  if (!inner) return basePath;
  const term = (inner.highlight || rawQuery || '').trim();
  const query = term ? `?find=${encodeURIComponent(term)}` : '';
  const hash = inner.anchor ? `#${inner.anchor}` : '';
  return `${basePath}${query}${hash}`;
}

export const SEARCH_NAVIGATE_EVENT = 'mltheta:search-navigate';

/**
 * Dispatches an in-page navigation hint when clicking a search result for the already-active lesson.
 */
export function notifyLessonSearchNavigate(href: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SEARCH_NAVIGATE_EVENT, { detail: { href } }));
}
